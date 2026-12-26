"""
Daily public-data collector for the Centre for Wildlife Studies (CWS)
Communication Analytics Dashboard.

Collects metrics from:
- YouTube Data API v3 / public RSS (@cwsindia)
- Instagram public profile via instaloader (no login)
- LinkedIn public company page (cwsindia)
- Google Places API (New) for Google Reviews
- Website SEO audit (requests + BeautifulSoup + polite sitemap crawl)
- Website Performance & Lighthouse scores (Google PageSpeed Insights API v5)

Missing or unavailable fields are omitted (never replaced with null/placeholders).
"""

from __future__ import annotations

import json
import logging
import os
import re
import socket
import ssl
import time
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import certifi
import instaloader
import requests
from bs4 import BeautifulSoup

# ---------------------------------------------------------------------------
# Configuration & Constants
# ---------------------------------------------------------------------------

IST = timezone(timedelta(hours=5, minutes=30))

ROOT_DIR = Path(__file__).resolve().parent
DOCS_DIR = ROOT_DIR / "docs"
DATA_FILE = DOCS_DIR / "data.json"
HISTORY_FILE = DOCS_DIR / "history.json"

YOUTUBE_HANDLE = "cwsindia"
YOUTUBE_URL = "https://www.youtube.com/@cwsindia"
INSTAGRAM_USERNAME = "cwsindia"
INSTAGRAM_URL = "https://www.instagram.com/cwsindia/"
LINKEDIN_SLUG = "cwsindia"
LINKEDIN_URL = "https://www.linkedin.com/company/cwsindia/"
WEBSITE_URL = "https://cwsindia.org/"

MAX_RECENT_POSTS = 10
MAX_SITEMAP_CRAWL_URLS = 50
DEFAULT_TIMEOUT = 20
MAX_RETRIES = 3

BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Upgrade-Insecure-Requests": "1",
}

BOT_HEADERS = {
    "User-Agent": "CWS-Communication-Analytics-Bot/1.0 (+https://cwsindia.org/)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("cws_collector")


class RedactKeys(logging.Filter):
    """Mask API keys that appear in URLs or error payloads before logging."""

    def filter(self, record: logging.LogRecord) -> bool:
        msg = re.sub(r"([?&]key=)[^&\s'\"]+", r"\1REDACTED", record.getMessage())
        record.msg = re.sub(r"AIza[0-9A-Za-z_-]{20,}", "AIzaREDACTED", msg)
        record.args = ()
        return True


logger.addFilter(RedactKeys())


# ---------------------------------------------------------------------------
# Generic Helpers
# ---------------------------------------------------------------------------


def omit_none(value: Any) -> Any:
    """Recursively strip keys with None values from dicts and None items from lists."""
    if isinstance(value, dict):
        cleaned = {}
        for k, v in value.items():
            if v is None:
                continue
            cleaned_v = omit_none(v)
            if cleaned_v is None:
                continue
            cleaned[k] = cleaned_v
        return cleaned
    if isinstance(value, list):
        return [omit_none(item) for item in value if item is not None]
    return value


def request_with_retry(
    method: str,
    url: str,
    *,
    max_retries: int = MAX_RETRIES,
    timeout: int = DEFAULT_TIMEOUT,
    backoff_base: float = 1.5,
    **kwargs: Any,
) -> requests.Response:
    """HTTP request wrapper with exponential backoff and rate-limit handling."""
    last_exc: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            resp = requests.request(method, url, timeout=timeout, **kwargs)
            if resp.status_code == 429 or resp.status_code >= 500:
                retry_after = resp.headers.get("Retry-After")
                wait_s = (
                    float(retry_after)
                    if retry_after and retry_after.isdigit()
                    else backoff_base ** attempt
                )
                if attempt < max_retries:
                    logger.warning(
                        "HTTP %s from %s (attempt %d/%d); retrying in %.1fs",
                        resp.status_code,
                        url,
                        attempt,
                        max_retries,
                        wait_s,
                    )
                    time.sleep(min(wait_s, 15.0))
                    continue
            return resp
        except requests.RequestException as exc:
            last_exc = exc
            if attempt < max_retries:
                wait_s = backoff_base ** attempt
                logger.warning(
                    "Request error for %s (attempt %d/%d): %s; retrying in %.1fs",
                    url,
                    attempt,
                    max_retries,
                    exc,
                    wait_s,
                )
                time.sleep(wait_s)
    if last_exc:
        raise last_exc
    raise RuntimeError(f"Failed request to {url} after {max_retries} attempts")


def load_json_safe(path: Path, default: Any) -> Any:
    """Load JSON from disk safely, returning default if missing or invalid."""
    if not path.exists():
        return default
    try:
        with path.open("r", encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning("Could not read %s (%s); using default.", path, exc)
        return default


def save_json(path: Path, payload: Any) -> None:
    """Write JSON atomically-ish with readable indentation."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as fh:
        json.dump(omit_none(payload), fh, indent=2, ensure_ascii=False)


def parse_iso_datetime(value: str | None) -> datetime | None:
    """Parse ISO-8601 timestamp into timezone-aware UTC datetime."""
    if not value:
        return None
    try:
        normalized = value.replace("Z", "+00:00")
        dt = datetime.fromisoformat(normalized)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def safe_int(value: Any) -> int | None:
    """Convert to non-negative int if valid, else None."""
    if value is None or isinstance(value, bool):
        return None
    try:
        iv = int(value)
        return iv if iv >= 0 else None
    except (TypeError, ValueError):
        return None


def parse_iso8601_duration(duration: str | None) -> int | None:
    """Parse YouTube ISO 8601 duration (e.g. PT1M30S) into total seconds."""
    if not duration:
        return None
    match = re.match(r"^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$", duration)
    if not match:
        return None
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    seconds = int(match.group(3) or 0)
    return hours * 3600 + minutes * 60 + seconds


def current_ist_month() -> str:
    """Return current YYYY-MM string in IST."""
    return datetime.now(IST).strftime("%Y-%m")


def month_label(ym: str) -> str:
    """Format '2026-12' as 'December 2026'."""
    try:
        return datetime.strptime(ym, "%Y-%m").strftime("%B %Y")
    except ValueError:
        return ym


def is_in_month(published_at: str | None, ym: str) -> bool:
    """Check whether an ISO timestamp falls inside YYYY-MM (in IST)."""
    dt = parse_iso_datetime(published_at)
    if not dt:
        return False
    return dt.astimezone(IST).strftime("%Y-%m") == ym


def merge_posts_by_id(
    existing: list[dict[str, Any]],
    fresh: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Merge post lists by post 'id', preferring fresher engagement metrics."""
    merged: dict[str, dict[str, Any]] = {}
    for p in existing or []:
        pid = str(p.get("id") or p.get("url") or len(merged))
        merged[pid] = dict(p)
    for p in fresh or []:
        pid = str(p.get("id") or p.get("url") or len(merged))
        prev = merged.get(pid, {})
        combined = {**prev, **omit_none(p)}
        merged[pid] = combined
    return sorted(
        merged.values(),
        key=lambda p: parse_iso_datetime(p.get("published_at"))
        or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )


# ---------------------------------------------------------------------------
# Social Metric Computation (Shared across YouTube, Facebook, Instagram)
# ---------------------------------------------------------------------------


TOPIC_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("Wild Shaale & Education", ("wild shaale", "school", "student", "education", "workshop", "training")),
    ("Wildlife Trade & Crime", ("trade", "trafficking", "primates", "illegal", "poaching", "seizure")),
    ("Tigers & Large Mammals", ("tiger", "elephant", "leopard", "corridor", "karanth", "dhole", "wolf", "mammal")),
    ("Species & Habitats", ("bat", "vulture", "bird", "amphibian", "reptile", "grassland", "mountain", "forest")),
    ("Research & Policy", ("study", "research", "published", "paper", "frontline", "policy", "scientist", "fellow", "report", "diplomacy")),
    ("Community & Careers", ("community", "hiring", "fellowship", "join", "women", "pastoralist", "indigenous", "donate", "donor")),
]


def classify_post_topic(text: str | None) -> str:
    """Assign a primary conservation topic based on caption/title keywords."""
    lower = (text or "").lower()
    for topic, keywords in TOPIC_RULES:
        if any(kw in lower for kw in keywords):
            return topic
    return "General Conservation"


def compute_social_metrics(
    posts: list[dict[str, Any]],
    *,
    followers: int | None = None,
    following: int | None = None,
    total_posts: int | None = None,
    extra: dict[str, Any] | None = None,
    max_posts: int | None = MAX_RECENT_POSTS,
) -> dict[str, Any]:
    """
    Compute standardized social metrics from posts (capped at max_posts when set).
    Any metric without underlying data is omitted (None -> stripped).
    """
    result: dict[str, Any] = {}
    if extra:
        result.update(extra)

    if followers is not None:
        result["followers"] = followers
    if following is not None:
        result["following"] = following
    if total_posts is not None:
        result["total_posts"] = total_posts

    if not posts:
        return omit_none(result)

    # Sort newest first when timestamps exist
    sorted_posts = sorted(
        posts,
        key=lambda p: parse_iso_datetime(p.get("published_at")) or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )
    if max_posts is not None:
        sorted_posts = sorted_posts[:max_posts]

    # Compute per-post interactions and conservation topic
    enriched_posts: list[dict[str, Any]] = []
    for p in sorted_posts:
        post_copy = dict(p)
        eng_parts = [
            v
            for k in ("likes", "comments", "shares")
            if (v := safe_int(post_copy.get(k))) is not None
        ]
        if eng_parts:
            post_copy["interactions"] = sum(eng_parts)
        if not post_copy.get("topic") and post_copy.get("title"):
            post_copy["topic"] = classify_post_topic(post_copy["title"])
        enriched_posts.append(omit_none(post_copy))

    result["recent_posts_count"] = len(enriched_posts)
    result["recent_posts"] = enriched_posts

    # Totals & averages across available fields
    for field, total_key, avg_key in (
        ("likes", "total_likes", "avg_likes"),
        ("comments", "total_comments", "avg_comments"),
        ("shares", "total_shares", "avg_shares"),
        ("views", "total_views", "avg_views"),
        ("interactions", "total_interactions", "avg_interactions"),
    ):
        vals = [p[field] for p in enriched_posts if isinstance(p.get(field), (int, float))]
        if vals:
            total_val = sum(vals)
            result[total_key] = total_val
            result[avg_key] = round(total_val / len(vals), 2)

    # Public engagement rate: avg interactions per post / followers * 100
    if (
        result.get("avg_interactions") is not None
        and followers is not None
        and followers > 0
    ):
        result["engagement_rate"] = round(
            (result["avg_interactions"] / followers) * 100, 2
        )

    # Posting frequency (posts per week across the collected recent posts)
    dates = [
        dt
        for p in enriched_posts
        if (dt := parse_iso_datetime(p.get("published_at"))) is not None
    ]
    if len(dates) >= 2:
        span_days = (max(dates) - min(dates)).total_seconds() / 86400.0
        # Minimum 1 day window to avoid division by zero if all posts occurred on the same day
        effective_weeks = max(span_days, 1.0) / 7.0
        result["posting_frequency"] = round(len(dates) / effective_weeks, 2)

    # Best and lowest performing posts (by interactions, fallback to views)
    scored = [
        p
        for p in enriched_posts
        if p.get("interactions") is not None or p.get("views") is not None
    ]
    if scored:
        score_fn = lambda p: (
            p.get("interactions") if p.get("interactions") is not None else -1,
            p.get("views") if p.get("views") is not None else -1,
        )
        result["best_post"] = max(scored, key=score_fn)
        if len(scored) >= 2:
            result["lowest_post"] = min(scored, key=score_fn)

    # Content type distribution
    dist: dict[str, int] = {}
    for p in enriched_posts:
        ctype = p.get("content_type")
        if ctype:
            dist[ctype] = dist.get(ctype, 0) + 1
    if dist:
        result["content_type_distribution"] = dist

    # Conservation topic performance breakdown
    topic_agg: dict[str, dict[str, Any]] = {}
    for p in enriched_posts:
        topic = p.get("topic")
        if not topic:
            continue
        bucket = topic_agg.setdefault(
            topic, {"topic": topic, "posts_count": 0, "total_interactions": 0, "_int_posts": 0}
        )
        bucket["posts_count"] += 1
        if p.get("interactions") is not None:
            bucket["total_interactions"] += p["interactions"]
            bucket["_int_posts"] += 1

    if topic_agg:
        topic_list = []
        for b in topic_agg.values():
            entry: dict[str, Any] = {"topic": b["topic"], "posts_count": b["posts_count"]}
            if b["_int_posts"] > 0:
                entry["total_interactions"] = b["total_interactions"]
                entry["avg_interactions"] = round(b["total_interactions"] / b["_int_posts"], 1)
            topic_list.append(entry)
        topic_list.sort(
            key=lambda x: (x.get("avg_interactions") or 0, x["posts_count"]), reverse=True
        )
        result["topic_distribution"] = topic_list

    return omit_none(result)


# ---------------------------------------------------------------------------
# 1. YouTube Collector (YouTube Data API v3)
# ---------------------------------------------------------------------------


def _collect_youtube_public_rss() -> dict[str, Any] | None:
    """Fallback public YouTube collector via @cwsindia HTML + official YouTube RSS feed."""
    resp = request_with_retry("GET", YOUTUBE_URL, headers=BROWSER_HEADERS)
    if resp.status_code != 200:
        logger.warning("[youtube] Public channel HTML returned %s", resp.status_code)
        return None

    cid_m = re.search(r'"externalId":"(UC[\w-]+)"', resp.text) or re.search(
        r"channel_id=(UC[\w-]+)", resp.text
    )
    if not cid_m:
        logger.warning("[youtube] Could not find channelId on public channel page.")
        return None
    channel_id = cid_m.group(1)

    sub_m = re.search(
        r"([\d,.]+\s*(?:[KMB]|thousand|million|billion)?)\s+subscribers",
        resp.text,
        re.IGNORECASE,
    )
    vid_m = re.search(r"([\d,]+)\s+videos", resp.text, re.IGNORECASE)
    followers = None
    if sub_m:
        raw_sub = (
            sub_m.group(1)
            .lower()
            .replace("thousand", "K")
            .replace("million", "M")
            .replace("billion", "B")
        )
        followers = _parse_human_count(raw_sub)
    total_posts = safe_int(vid_m.group(1).replace(",", "")) if vid_m else None

    rss_url = f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"
    rss_resp = request_with_retry("GET", rss_url, headers=BOT_HEADERS)
    if rss_resp.status_code != 200:
        logger.warning("[youtube] RSS feed returned %s", rss_resp.status_code)
        return None

    soup = BeautifulSoup(rss_resp.text, "xml")
    author_el = soup.find("author")
    channel_title = (
        author_el.find("name").get_text(strip=True)
        if author_el and author_el.find("name")
        else None
    )

    posts: list[dict[str, Any]] = []
    for entry in soup.find_all("entry"):
        vid_el = entry.find("videoId")
        vid_id = vid_el.get_text(strip=True) if vid_el else None
        if not vid_id:
            continue
        title_el = entry.find("title")
        title = title_el.get_text(strip=True) if title_el else f"YouTube Video ({vid_id})"
        pub_el = entry.find("published")
        published_at = pub_el.get_text(strip=True) if pub_el else None
        thumb_el = entry.find("thumbnail")
        thumb_url = (
            thumb_el.get("url")
            if thumb_el and thumb_el.get("url")
            else f"https://i.ytimg.com/vi/{vid_id}/hqdefault.jpg"
        )
        desc_el = entry.find("description")
        desc = desc_el.get_text(strip=True) if desc_el else ""
        stats_el = entry.find("statistics")
        views = safe_int(stats_el.get("views")) if stats_el else None
        star_el = entry.find("starRating")
        likes = safe_int(star_el.get("count")) if star_el else None
        is_short = "#short" in title.lower() or "#shorts" in desc.lower()

        posts.append(
            {
                "id": vid_id,
                "title": title,
                "url": f"https://www.youtube.com/watch?v={vid_id}",
                "thumbnail_url": thumb_url,
                "published_at": published_at,
                "content_type": "short" if is_short else "video",
                "likes": likes,
                "views": views,
            }
        )

    if followers is None and not posts:
        return None

    metrics = compute_social_metrics(
        posts,
        followers=followers,
        total_posts=total_posts,
        extra={
            "platform": "youtube",
            "label": "YouTube",
            "profile_url": YOUTUBE_URL,
            "handle": f"@{YOUTUBE_HANDLE}",
            "channel_title": channel_title,
            "source_mode": "public_rss",
        },
    )
    metrics["_all_scanned_posts"] = posts
    logger.info(
        "[youtube] Collected via public RSS (followers=%s, recent_posts=%s)",
        metrics.get("followers"),
        metrics.get("recent_posts_count", 0),
    )
    return metrics


def collect_youtube(api_key: str | None = None) -> dict[str, Any] | None:
    """Collect public YouTube metrics via Data API v3, falling back to public RSS if unconfigured."""
    key = api_key if api_key is not None else os.getenv("YOUTUBE_API_KEY")
    if not key:
        logger.info("[youtube] YOUTUBE_API_KEY not set; using public channel + YouTube RSS fallback.")
        return _collect_youtube_public_rss()

    base = "https://www.googleapis.com/youtube/v3"

    # Resolve channel by handle
    channel_item = None
    for handle in (YOUTUBE_HANDLE, f"@{YOUTUBE_HANDLE}"):
        resp = request_with_retry(
            "GET",
            f"{base}/channels",
            params={
                "part": "snippet,statistics,contentDetails",
                "forHandle": handle,
                "key": key,
            },
        )
        if resp.status_code == 200:
            items = resp.json().get("items") or []
            if items:
                channel_item = items[0]
                break
        else:
            logger.warning("[youtube] channels API returned %s: %s", resp.status_code, resp.text[:200])

    if not channel_item:
        logger.warning("[youtube] API did not resolve channel; falling back to public RSS.")
        return _collect_youtube_public_rss()

    stats = channel_item.get("statistics", {})
    snippet = channel_item.get("snippet", {})
    uploads_id = (
        channel_item.get("contentDetails", {})
        .get("relatedPlaylists", {})
        .get("uploads")
    )

    followers = (
        None
        if stats.get("hiddenSubscriberCount")
        else safe_int(stats.get("subscriberCount"))
    )
    total_posts = safe_int(stats.get("videoCount"))
    channel_total_views = safe_int(stats.get("viewCount"))

    posts: list[dict[str, Any]] = []
    if uploads_id:
        target_ym = current_ist_month()
        video_ids: list[str] = []
        page_token: str | None = None
        for _ in range(4):  # up to 200 recent videos to cover full active month
            pl_params: dict[str, Any] = {
                "part": "snippet,contentDetails",
                "playlistId": uploads_id,
                "maxResults": 50,
                "key": key,
            }
            if page_token:
                pl_params["pageToken"] = page_token
            pl_resp = request_with_retry("GET", f"{base}/playlistItems", params=pl_params)
            if pl_resp.status_code != 200:
                break
            pl_json = pl_resp.json()
            pl_items = pl_json.get("items") or []
            older_found = False
            for item in pl_items:
                vid_id = item.get("contentDetails", {}).get("videoId")
                pub_at = item.get("snippet", {}).get("publishedAt")
                if vid_id:
                    video_ids.append(vid_id)
                if pub_at and not is_in_month(pub_at, target_ym) and len(video_ids) >= MAX_RECENT_POSTS:
                    older_found = True
            page_token = pl_json.get("nextPageToken")
            if older_found or not page_token:
                break

        for offset in range(0, len(video_ids), 50):
            batch_ids = video_ids[offset : offset + 50]
            vid_resp = request_with_retry(
                "GET",
                f"{base}/videos",
                params={
                    "part": "snippet,statistics,contentDetails",
                    "id": ",".join(batch_ids),
                    "key": key,
                },
            )
            if vid_resp.status_code != 200:
                continue
            for v in vid_resp.json().get("items") or []:
                v_snip = v.get("snippet", {})
                v_stat = v.get("statistics", {})
                v_cd = v.get("contentDetails", {})
                vid_id = v.get("id")
                title = (v_snip.get("title") or "").strip()
                desc = v_snip.get("description") or ""
                dur_s = parse_iso8601_duration(v_cd.get("duration"))
                is_short = (
                    (dur_s is not None and dur_s <= 60)
                    or "#short" in title.lower()
                    or "#shorts" in desc.lower()
                )
                thumbs = v_snip.get("thumbnails") or {}
                thumb_url = (
                    (thumbs.get("high") or {}).get("url")
                    or (thumbs.get("medium") or {}).get("url")
                    or (thumbs.get("default") or {}).get("url")
                    or f"https://i.ytimg.com/vi/{vid_id}/hqdefault.jpg"
                )
                posts.append(
                    {
                        "id": vid_id,
                        "title": title or f"YouTube Video ({vid_id})",
                        "url": f"https://www.youtube.com/watch?v={vid_id}",
                        "thumbnail_url": thumb_url,
                        "published_at": v_snip.get("publishedAt"),
                        "content_type": "short" if is_short else "video",
                        "likes": safe_int(v_stat.get("likeCount")),
                        "comments": safe_int(v_stat.get("commentCount")),
                        "views": safe_int(v_stat.get("viewCount")),
                    }
                )

    metrics = compute_social_metrics(
        posts,
        followers=followers,
        total_posts=total_posts,
        extra={
            "platform": "youtube",
            "label": "YouTube",
            "profile_url": YOUTUBE_URL,
            "handle": f"@{YOUTUBE_HANDLE}",
            "channel_title": snippet.get("title"),
            "channel_total_views": channel_total_views,
        },
    )
    metrics["_all_scanned_posts"] = posts
    logger.info(
        "[youtube] Collected OK (followers=%s, recent_posts=%s)",
        metrics.get("followers"),
        metrics.get("recent_posts_count", 0),
    )
    return metrics


# ---------------------------------------------------------------------------
# 2. Instagram Collector (instaloader without login)
# ---------------------------------------------------------------------------


def collect_instagram(username: str = INSTAGRAM_USERNAME) -> dict[str, Any] | None:
    """Collect public Instagram profile & up to 10 recent posts via instaloader (no login)."""
    loader = instaloader.Instaloader(
        quiet=True,
        download_pictures=False,
        download_videos=False,
        download_video_thumbnails=False,
        download_geotags=False,
        download_comments=False,
        save_metadata=False,
        max_connection_attempts=MAX_RETRIES,
    )

    profile = instaloader.Profile.from_username(loader.context, username)
    followers = safe_int(profile.followers)
    following = safe_int(profile.followees)
    total_posts = safe_int(profile.mediacount)

    target_ym = current_ist_month()
    month_start_utc = datetime.strptime(f"{target_ym}-01", "%Y-%m-%d").replace(tzinfo=IST).astimezone(timezone.utc)
    posts: list[dict[str, Any]] = []
    older_streak = 0

    for idx, post in enumerate(profile.get_posts()):
        if idx >= 60:
            break
        post_dt_utc = post.date_utc.replace(tzinfo=timezone.utc)
        product_type = getattr(post, "product_type", None)
        if product_type == "clips":
            ctype = "reel"
        elif post.is_video:
            ctype = "video"
        else:
            ctype = "image"

        caption = (post.caption or "").strip().replace("\n", " ")
        title = (caption[:90] + "…") if len(caption) > 90 else caption
        if not title:
            title = f"Instagram {ctype} ({post.shortcode})"

        views = (
            safe_int(post.video_view_count)
            if post.is_video and post.video_view_count is not None
            else None
        )

        posts.append(
            {
                "id": post.shortcode,
                "title": title,
                "url": f"https://www.instagram.com/p/{post.shortcode}/",
                "thumbnail_url": post.url,
                "published_at": post_dt_utc.isoformat().replace("+00:00", "Z"),
                "content_type": ctype,
                "likes": safe_int(post.likes),
                "comments": safe_int(post.comments),
                "views": views,
            }
        )

        if post_dt_utc < month_start_utc:
            older_streak += 1
        else:
            older_streak = 0

        # Stop once we have >= 10 recent posts AND moved clearly past the active month
        if len(posts) >= MAX_RECENT_POSTS and older_streak >= 3:
            break

    metrics = compute_social_metrics(
        posts,
        followers=followers,
        following=following,
        total_posts=total_posts,
        extra={
            "platform": "instagram",
            "label": "Instagram",
            "profile_url": INSTAGRAM_URL,
            "handle": f"@{username}",
        },
    )
    metrics["_all_scanned_posts"] = posts
    logger.info(
        "[instagram] Collected OK (followers=%s, recent_posts=%s, scanned=%s)",
        metrics.get("followers"),
        metrics.get("recent_posts_count", 0),
        len(posts),
    )
    return metrics


def _parse_human_count(raw: str | None) -> int | None:
    """Parse counts like '18,193' or '18.2K' into integer."""
    if not raw:
        return None
    cleaned = raw.strip().replace(",", "").upper()
    m = re.match(r"^([\d.]+)\s*([KMB])?$", cleaned)
    if not m:
        return None
    num = float(m.group(1))
    suffix = m.group(2)
    mult = {"K": 1_000, "M": 1_000_000, "B": 1_000_000_000}.get(suffix, 1)
    return int(round(num * mult))


# ---------------------------------------------------------------------------
# 3. LinkedIn Collector (Public Company Page HTML)
# ---------------------------------------------------------------------------


def _parse_linkedin_timestamp(urn: str | None, rel_time: str | None) -> str | None:
    """Decode LinkedIn Snowflake activity ID timestamp or fallback to relative time text."""
    if urn:
        m = re.search(r"(\d+)$", urn)
        if m:
            try:
                ms = int(m.group(1)) >> 22
                if 1_400_000_000_000 < ms < 2_500_000_000_000:
                    return (
                        datetime.fromtimestamp(ms / 1000.0, tz=timezone.utc)
                        .isoformat()
                        .replace("+00:00", "Z")
                    )
            except (ValueError, OSError):
                pass
    if rel_time:
        rm = re.match(r"(\d+)\s*(m|h|d|w|mo|y)", rel_time.strip().lower())
        if rm:
            qty = int(rm.group(1))
            unit = rm.group(2)
            days_map = {"m": 0, "h": qty / 24.0, "d": qty, "w": qty * 7, "mo": qty * 30, "y": qty * 365}
            dt = datetime.now(timezone.utc) - timedelta(days=days_map.get(unit, 0))
            return dt.isoformat().replace("+00:00", "Z")
    return None


def _parse_linkedin_public_html(html: str, company_slug: str) -> dict[str, Any]:
    """Extract followers and up to 10 recent public posts from LinkedIn company HTML."""
    soup = BeautifulSoup(html, "lxml")
    followers = None

    candidates = []
    for meta in soup.find_all("meta"):
        if meta.get("name") == "description" or meta.get("property") in ("og:description", "description"):
            if meta.get("content"):
                candidates.append(meta["content"])
    candidates.append(html)

    for text in candidates:
        m_f = re.search(r"([\d,]+(?:\.\d+)?[KMB]?)\s+followers", text, re.IGNORECASE)
        if m_f:
            followers = _parse_human_count(m_f.group(1))
            if followers is not None:
                break

    posts: list[dict[str, Any]] = []
    for card in soup.select("article.main-feed-activity-card")[:MAX_RECENT_POSTS]:
        urn = card.get("data-activity-urn")
        pid = urn.split(":")[-1] if urn else str(len(posts) + 1)
        post_url = (
            f"https://www.linkedin.com/feed/update/{urn}/"
            if urn
            else f"https://www.linkedin.com/company/{company_slug}/"
        )

        text_el = card.select_one(
            ".attributed-text-segment-list__content, [data-test-id='main-feed-activity-card__commentary']"
        )
        raw_text = text_el.get_text(" ", strip=True) if text_el else ""
        title = (raw_text[:90] + "…") if len(raw_text) > 90 else (raw_text or f"LinkedIn Post ({pid})")

        time_el = card.select_one("time")
        rel_time = time_el.get_text(strip=True) if time_el else None
        published_at = _parse_linkedin_timestamp(urn, rel_time)

        rx_el = card.select_one("[data-test-id='social-actions__reactions']")
        likes = safe_int(rx_el.get("data-num-reactions")) if rx_el else None
        if likes is None and rx_el:
            m_rx = re.search(r"(\d[\d,]*)", rx_el.get_text(strip=True))
            likes = safe_int(m_rx.group(1).replace(",", "")) if m_rx else None

        cm_el = card.select_one("a[data-test-id='social-actions__comments']")
        comments = safe_int(cm_el.get("data-num-comments")) if cm_el else None
        if comments is None and cm_el:
            m_cm = re.search(r"(\d[\d,]*)", cm_el.get_text(strip=True))
            comments = safe_int(m_cm.group(1).replace(",", "")) if m_cm else None
        elif comments is None and likes is not None:
            # LinkedIn omits the comments link in guest view when a post has 0 comments
            comments = 0

        media_imgs = [
            img.get("data-delayed-url") or img.get("src")
            for img in card.select("img")
            if (img.get("data-delayed-url") or img.get("src"))
            and "company-logo" not in (img.get("data-delayed-url") or img.get("src") or "")
            and "static.licdn.com" not in (img.get("data-delayed-url") or img.get("src") or "")
        ]
        thumb_url = media_imgs[0] if media_imgs else None
        has_video = bool(card.select_one("video"))

        if has_video:
            ctype = "video"
        elif thumb_url:
            ctype = "image"
        else:
            ctype = "text"

        posts.append(
            {
                "id": pid,
                "title": title,
                "url": post_url,
                "thumbnail_url": thumb_url,
                "published_at": published_at,
                "content_type": ctype,
                "likes": likes,
                "comments": comments,
            }
        )

    return {"followers": followers, "posts": posts}


def collect_linkedin(company_slug: str = LINKEDIN_SLUG) -> dict[str, Any] | None:
    """Collect public LinkedIn company followers and recent 10 posts from public HTML."""
    company_url = f"https://www.linkedin.com/company/{company_slug}/"
    resp = request_with_retry("GET", company_url, headers=BROWSER_HEADERS)
    if resp.status_code != 200:
        logger.warning("[linkedin] Public page returned status %s", resp.status_code)
        return None

    parsed = _parse_linkedin_public_html(resp.text, company_slug)
    followers = parsed.get("followers")
    posts = parsed.get("posts") or []

    if followers is None and not posts:
        logger.warning("[linkedin] No public metrics extracted (possible authwall).")
        return None

    metrics = compute_social_metrics(
        posts,
        followers=followers,
        extra={
            "platform": "linkedin",
            "label": "LinkedIn",
            "profile_url": company_url,
            "handle": company_slug,
        },
    )
    metrics["_all_scanned_posts"] = posts
    logger.info(
        "[linkedin] Collected OK (followers=%s, recent_posts=%s)",
        metrics.get("followers"),
        metrics.get("recent_posts_count", 0),
    )
    return metrics


# ---------------------------------------------------------------------------
# 4. Google Reviews Collector (Google Places API New)
# ---------------------------------------------------------------------------


def collect_google_reviews(
    api_key: str | None = None,
    place_id: str | None = None,
) -> dict[str, Any] | None:
    """Collect Google Rating and Review Count via Google Places API (New)."""
    key = api_key if api_key is not None else os.getenv("PLACES_API_KEY")
    pid = place_id if place_id is not None else os.getenv("PLACE_ID")
    if not key or not pid:
        logger.warning("[google_reviews] Skipped: PLACES_API_KEY or PLACE_ID is not set.")
        return None

    url = f"https://places.googleapis.com/v1/places/{pid}"
    headers = {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,googleMapsUri",
    }
    resp = request_with_retry("GET", url, headers=headers)
    if resp.status_code != 200:
        logger.error(
            "[google_reviews] Places API returned %s: %s",
            resp.status_code,
            resp.text[:250],
        )
        return None

    data = resp.json()
    rating = data.get("rating")
    total_reviews = safe_int(data.get("userRatingCount"))
    if rating is None and total_reviews is None:
        logger.warning("[google_reviews] Places API returned no rating or review count.")
        return None

    display_name = (data.get("displayName") or {}).get("text")
    result = omit_none(
        {
            "place_id": pid,
            "place_name": display_name,
            "rating": round(float(rating), 2) if rating is not None else None,
            "total_reviews": total_reviews,
            "maps_url": data.get("googleMapsUri"),
        }
    )
    logger.info(
        "[google_reviews] Collected OK (rating=%s, total_reviews=%s)",
        result.get("rating"),
        result.get("total_reviews"),
    )
    return result


# ---------------------------------------------------------------------------
# 5. Website Performance Collector (Google PageSpeed Insights API v5)
# ---------------------------------------------------------------------------


def _run_psi_strategy(url: str, strategy: str, api_key: str | None) -> dict[str, Any] | None:
    """Run PageSpeed Insights for 'mobile' or 'desktop'."""
    endpoint = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
    params: list[tuple[str, str]] = [
        ("url", url),
        ("strategy", strategy),
        ("category", "performance"),
        ("category", "accessibility"),
        ("category", "best-practices"),
        ("category", "seo"),
    ]
    if api_key:
        params.append(("key", api_key))

    resp = request_with_retry("GET", endpoint, params=params, timeout=60)
    if resp.status_code != 200:
        logger.warning(
            "[performance] PSI (%s) returned HTTP %s: %s",
            strategy,
            resp.status_code,
            resp.text[:220],
        )
        return None
    return resp.json()


def collect_performance(
    url: str = WEBSITE_URL,
    api_key: str | None = None,
) -> tuple[dict[str, Any] | None, float | None]:
    """
    Collect Lighthouse performance, accessibility, best-practices, CWV, and resource diagnostics.
    Returns (performance_dict_or_None, lighthouse_seo_score_or_None).
    """
    key = api_key if api_key is not None else os.getenv("PSI_API_KEY")
    if not key:
        logger.info("[performance] PSI_API_KEY not set; attempting unauthenticated PSI query.")

    mobile_json = _run_psi_strategy(url, "mobile", key)
    desktop_json = _run_psi_strategy(url, "desktop", key)

    primary = mobile_json or desktop_json
    if not primary:
        logger.warning("[performance] Both mobile and desktop PSI requests failed.")
        return None, None

    def cat_score(payload: dict[str, Any] | None, cat: str) -> float | None:
        if not payload:
            return None
        raw = payload.get("lighthouseResult", {}).get("categories", {}).get(cat, {}).get("score")
        return round(float(raw) * 100, 1) if raw is not None else None

    mobile_perf = cat_score(mobile_json, "performance")
    desktop_perf = cat_score(desktop_json, "performance")
    seo_score = cat_score(mobile_json, "seo") or cat_score(desktop_json, "seo")
    acc_score = cat_score(primary, "accessibility")
    bp_score = cat_score(primary, "best-practices")

    audits = primary.get("lighthouseResult", {}).get("audits", {})

    def audit_num(audit_id: str) -> float | None:
        val = audits.get(audit_id, {}).get("numericValue")
        return round(float(val), 2) if val is not None else None

    def audit_savings_bytes(audit_id: str) -> int | None:
        val = audits.get(audit_id, {}).get("details", {}).get("overallSavingsBytes")
        return safe_int(round(val)) if val is not None else None

    # INP ONLY if public field data exists
    inp_ms = None
    for src in (mobile_json, desktop_json):
        if not src:
            continue
        metrics_field = src.get("loadingExperience", {}).get("metrics", {})
        inp_obj = metrics_field.get("INTERACTION_TO_NEXT_PAINT")
        if isinstance(inp_obj, dict) and inp_obj.get("percentile") is not None:
            inp_ms = round(float(inp_obj["percentile"]), 1)
            break

    # Resource breakdown from resource-summary
    js_bytes = css_bytes = img_bytes = total_requests = None
    res_items = audits.get("resource-summary", {}).get("details", {}).get("items") or []
    for item in res_items:
        rtype = item.get("resourceType")
        size = safe_int(item.get("transferSize"))
        if rtype == "script":
            js_bytes = size
        elif rtype == "stylesheet":
            css_bytes = size
        elif rtype == "image":
            img_bytes = size
        elif rtype == "total":
            total_requests = safe_int(item.get("requestCount"))

    if total_requests is None:
        net_items = audits.get("network-requests", {}).get("details", {}).get("items")
        if isinstance(net_items, list):
            total_requests = len(net_items)

    # Render-blocking resources
    rb_audit = audits.get("render-blocking-resources", {})
    rb_items = rb_audit.get("details", {}).get("items")
    rb_count = len(rb_items) if isinstance(rb_items, list) else None
    rb_savings_ms = rb_audit.get("details", {}).get("overallSavingsMs")

    # Compression & Caching efficiency (Lighthouse audit scores 0-100)
    comp_score = audits.get("uses-text-compression", {}).get("score")
    cache_score = audits.get("uses-long-cache-ttl", {}).get("score")

    # Page load time: interactive (TTI) or metrics observedLoad
    page_load_ms = audit_num("interactive")
    metrics_items = audits.get("metrics", {}).get("details", {}).get("items") or []
    if metrics_items and isinstance(metrics_items[0], dict):
        obs_load = metrics_items[0].get("observedLoad")
        if obs_load is not None:
            page_load_ms = round(float(obs_load), 2)

    perf_data = omit_none(
        {
            "url": url,
            "lighthouse_performance_score": mobile_perf if mobile_perf is not None else desktop_perf,
            "mobile_performance_score": mobile_perf,
            "desktop_performance_score": desktop_perf,
            "lighthouse_accessibility_score": acc_score,
            "lighthouse_best_practices_score": bp_score,
            "page_load_time_ms": page_load_ms,
            "fcp_ms": audit_num("first-contentful-paint"),
            "lcp_ms": audit_num("largest-contentful-paint"),
            "cls": round(float(audits["cumulative-layout-shift"]["numericValue"]), 3)
            if audits.get("cumulative-layout-shift", {}).get("numericValue") is not None
            else None,
            "inp_ms": inp_ms,
            "tbt_ms": audit_num("total-blocking-time"),
            "ttfb_ms": audit_num("server-response-time"),
            "speed_index_ms": audit_num("speed-index"),
            "total_page_size_bytes": safe_int(
                round(audits["total-byte-weight"]["numericValue"])
            )
            if audits.get("total-byte-weight", {}).get("numericValue") is not None
            else None,
            "total_http_requests": total_requests,
            "js_size_bytes": js_bytes,
            "css_size_bytes": css_bytes,
            "image_size_bytes": img_bytes,
            "unused_js_bytes": audit_savings_bytes("unused-javascript"),
            "unused_css_bytes": audit_savings_bytes("unused-css-rules"),
            "render_blocking_count": rb_count,
            "render_blocking_savings_ms": round(float(rb_savings_ms), 1)
            if rb_savings_ms is not None
            else None,
            "resource_compression_score": round(float(comp_score) * 100, 1)
            if comp_score is not None
            else None,
            "browser_caching_score": round(float(cache_score) * 100, 1)
            if cache_score is not None
            else None,
        }
    )

    logger.info(
        "[performance] Collected OK (mobile=%s, desktop=%s, seo=%s)",
        perf_data.get("mobile_performance_score"),
        perf_data.get("desktop_performance_score"),
        seo_score,
    )
    return perf_data, seo_score


# ---------------------------------------------------------------------------
# 6. Website SEO Collector (requests + BeautifulSoup + polite sitemap crawl)
# ---------------------------------------------------------------------------


def _check_ssl_certificate(hostname: str) -> tuple[bool | None, int | None]:
    """Verify SSL certificate validity and days until expiry using certifi CA bundle."""
    try:
        cafile = certifi.where() if certifi else None
        ctx = ssl.create_default_context(cafile=cafile)
        with socket.create_connection((hostname, 443), timeout=10) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                not_after = cert.get("notAfter")
                if not_after:
                    expiry = datetime.strptime(not_after, "%b %d %H:%M:%S %Y %Z").replace(
                        tzinfo=timezone.utc
                    )
                    days = (expiry - datetime.now(timezone.utc)).days
                    return True, days
                return True, None
    except Exception as exc:
        logger.warning("[seo] SSL check failed for %s: %s", hostname, exc)
        return False, None


def _extract_sitemap_urls(
    sitemap_urls: list[str],
    max_sitemaps: int = 15,
) -> tuple[bool, list[str]]:
    """Recursively parse XML sitemaps and sitemapindex files."""
    collected_urls: list[str] = []
    seen_urls: set[str] = set()
    visited_sitemaps: set[str] = set()
    queue = list(sitemap_urls)
    found_any_sitemap = False

    while queue and len(visited_sitemaps) < max_sitemaps:
        sm_url = queue.pop(0)
        if sm_url in visited_sitemaps:
            continue
        visited_sitemaps.add(sm_url)

        try:
            resp = request_with_retry("GET", sm_url, headers=BOT_HEADERS, timeout=15)
        except Exception:
            continue
        if resp.status_code != 200 or not resp.text.strip():
            continue

        found_any_sitemap = True
        soup = BeautifulSoup(resp.text, "xml")

        # Handle <sitemapindex>
        for sm_tag in soup.find_all("sitemap"):
            loc = sm_tag.find("loc")
            if loc and loc.get_text(strip=True):
                child = loc.get_text(strip=True)
                if child not in visited_sitemaps:
                    queue.append(child)

        # Handle <urlset>
        for url_tag in soup.find_all("url"):
            loc = url_tag.find("loc")
            if loc and loc.get_text(strip=True):
                u = loc.get_text(strip=True)
                if u not in seen_urls:
                    seen_urls.add(u)
                    collected_urls.append(u)

    return found_any_sitemap, collected_urls


def _is_clean_url(url: str) -> bool:
    """Heuristic check for clean SEO-friendly URL structure."""
    parsed = urlparse(url)
    path = parsed.path or "/"
    if parsed.query:
        return False
    if "_" in path or any(ch.isupper() for ch in path):
        return False
    return True


def collect_seo(
    base_url: str = WEBSITE_URL,
    lighthouse_seo_score: float | None = None,
    max_crawl_urls: int = MAX_SITEMAP_CRAWL_URLS,
    crawl_delay: float = 1.0,
) -> dict[str, Any] | None:
    """Perform on-page + technical + polite sitemap SEO audit on cwsindia.org."""
    parsed_base = urlparse(base_url)
    origin = f"{parsed_base.scheme}://{parsed_base.netloc}"

    resp = request_with_retry("GET", base_url, headers=BOT_HEADERS)
    http_status = resp.status_code
    redirect_count = len(resp.history)
    final_url = resp.url
    https_available = final_url.startswith("https://")
    ssl_valid, ssl_expiry_days = _check_ssl_certificate(parsed_base.hostname or "")

    soup = BeautifulSoup(resp.text, "lxml")

    title_text = soup.title.get_text(strip=True) if soup.title and soup.title.string else None
    title_length = len(title_text) if title_text else None

    meta_desc_tag = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
    meta_desc = (
        meta_desc_tag.get("content", "").strip()
        if meta_desc_tag and meta_desc_tag.get("content")
        else None
    )
    meta_desc_len = len(meta_desc) if meta_desc else None

    h1_tags = [h.get_text(strip=True) for h in soup.find_all("h1") if h.get_text(strip=True)]
    h2_count = len(soup.find_all("h2"))
    h3_count = len(soup.find_all("h3"))
    h1_count = len(h1_tags)
    missing_h1 = h1_count == 0

    canonical_tag = soup.find("link", rel=lambda v: v and "canonical" in [x.lower() for x in (v if isinstance(v, list) else [v])])
    canonical_url = canonical_tag.get("href").strip() if canonical_tag and canonical_tag.get("href") else None

    viewport_tag = soup.find("meta", attrs={"name": re.compile(r"^viewport$", re.I)})
    mobile_viewport = bool(viewport_tag and viewport_tag.get("content"))

    # Indexability
    robots_meta = soup.find("meta", attrs={"name": re.compile(r"^robots$", re.I)})
    robots_meta_content = (robots_meta.get("content") or "").lower() if robots_meta else ""
    x_robots = (resp.headers.get("X-Robots-Tag") or "").lower()
    noindex_flag = ("noindex" in robots_meta_content) or ("noindex" in x_robots)

    # robots.txt + sitemap discovery
    robots_url = f"{origin}/robots.txt"
    robots_txt_available = False
    rp = RobotFileParser()
    sitemap_candidates: list[str] = []
    try:
        r_rob = request_with_retry("GET", robots_url, headers=BOT_HEADERS, timeout=10)
        if r_rob.status_code == 200 and r_rob.text.strip():
            robots_txt_available = True
            rp.parse(r_rob.text.splitlines())
            for line in r_rob.text.splitlines():
                if line.lower().startswith("sitemap:"):
                    sm = line.split(":", 1)[1].strip()
                    if sm.endswith(".xml") and sm not in sitemap_candidates:
                        sitemap_candidates.append(sm)
        else:
            rp.parse([])
    except Exception:
        rp.parse([])

    if not sitemap_candidates:
        sitemap_candidates.append(f"{origin}/sitemap.xml")

    allowed_home = rp.can_fetch("*", final_url) if robots_txt_available else True
    indexable = (not noindex_flag) and allowed_home and (200 <= http_status < 300)

    # Schema.org structured data
    schema_types: list[str] = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            ld = json.loads(script.string or "{}")
            nodes = ld.get("@graph", [ld]) if isinstance(ld, dict) else (ld if isinstance(ld, list) else [])
            for node in nodes:
                if isinstance(node, dict) and node.get("@type"):
                    t = node["@type"]
                    if isinstance(t, list):
                        schema_types.extend(str(x) for x in t)
                    else:
                        schema_types.append(str(t))
        except json.JSONDecodeError:
            continue
    for el in soup.find_all(attrs={"itemtype": True}):
        schema_types.append(el["itemtype"].rstrip("/").split("/")[-1])
    schema_types = sorted(set(schema_types))
    schema_org_present = len(schema_types) > 0

    # Open Graph & Twitter/X Card
    og_tags = soup.find_all("meta", attrs={"property": re.compile(r"^og:", re.I)})
    open_graph_present = len(og_tags) > 0

    tw_tags = soup.find_all("meta", attrs={"name": re.compile(r"^twitter:", re.I)})
    twitter_card_present = len(tw_tags) > 0
    tw_card_tag = soup.find("meta", attrs={"name": re.compile(r"^twitter:card$", re.I)})
    twitter_card_type = tw_card_tag.get("content") if tw_card_tag and tw_card_tag.get("content") else None

    # Links & Images on homepage
    internal_links: list[str] = []
    external_links: list[str] = []
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        abs_url = urljoin(final_url, href)
        netloc = urlparse(abs_url).netloc.lower()
        if netloc == parsed_base.netloc.lower():
            internal_links.append(abs_url)
        elif abs_url.startswith(("http://", "https://")):
            external_links.append(abs_url)

    imgs = soup.find_all("img")
    image_count = len(imgs)
    imgs_with_alt = sum(1 for img in imgs if (img.get("alt") or "").strip())
    images_missing_alt_urls = list(
        dict.fromkeys(
            urljoin(final_url, img["src"].strip())
            for img in imgs
            if img.get("src") and not img["src"].startswith("data:") and not (img.get("alt") or "").strip()
        )
    )[:25]
    image_alt_coverage = (
        round((imgs_with_alt / image_count) * 100, 1) if image_count > 0 else None
    )

    # Check sample of homepage links for broken links (status 404/410/>=500 or connection error)
    unique_check_links = list(dict.fromkeys(internal_links[:15] + external_links[:10]))
    broken_links_detail: list[dict[str, Any]] = []
    for link in unique_check_links:
        try:
            lr = requests.head(link, headers=BOT_HEADERS, timeout=8, allow_redirects=True)
            if lr.status_code == 405:
                lr = requests.get(link, headers=BOT_HEADERS, timeout=8, allow_redirects=True)
            if lr.status_code in (404, 410) or lr.status_code >= 500:
                broken_links_detail.append({"url": link, "status": lr.status_code})
        except requests.RequestException:
            broken_links_detail.append({"url": link, "status": "connection_error"})
    broken_link_count = len(broken_links_detail)

    # Check homepage images for broken images
    img_urls = list(
        dict.fromkeys(
            urljoin(final_url, img["src"].strip())
            for img in imgs
            if img.get("src") and not img["src"].startswith("data:")
        )
    )[:30]
    broken_images_detail: list[dict[str, Any]] = []
    for img_url in img_urls:
        try:
            ir = requests.head(img_url, headers=BOT_HEADERS, timeout=8, allow_redirects=True)
            if ir.status_code == 405:
                ir = requests.get(img_url, headers=BOT_HEADERS, timeout=8, allow_redirects=True)
            if ir.status_code >= 400:
                broken_images_detail.append({"url": img_url, "status": ir.status_code})
        except requests.RequestException:
            broken_images_detail.append({"url": img_url, "status": "connection_error"})
    broken_image_count = len(broken_images_detail)

    # Sitemap + polite crawl (up to 50 URLs, 1 req/s, respecting robots.txt)
    sitemap_available, sitemap_urls = _extract_sitemap_urls(sitemap_candidates)
    sitemap_url_count = len(sitemap_urls) if sitemap_available else None
    crawlable_urls = (
        [u for u in sitemap_urls if (not robots_txt_available or rp.can_fetch("*", u))]
        if sitemap_available
        else []
    )
    crawlable_page_count = len(crawlable_urls) if sitemap_available else None

    crawled_pages = 0
    title_map: dict[str, list[str]] = {}
    desc_map: dict[str, list[str]] = {}
    missing_desc_urls: list[str] = []
    clean_url_hits = 0

    for idx, page_url in enumerate(crawlable_urls[:max_crawl_urls]):
        if idx > 0 and crawl_delay > 0:
            time.sleep(crawl_delay)
        try:
            pr = requests.get(page_url, headers=BOT_HEADERS, timeout=12)
            if pr.status_code != 200:
                continue
            crawled_pages += 1
            if _is_clean_url(page_url):
                clean_url_hits += 1
            psoup = BeautifulSoup(pr.text, "lxml")
            ptitle = (
                psoup.title.get_text(strip=True)
                if psoup.title and psoup.title.string
                else ""
            )
            if ptitle:
                title_map.setdefault(ptitle, []).append(page_url)
            pmd = psoup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
            pdesc = pmd.get("content", "").strip() if pmd and pmd.get("content") else ""
            if pdesc:
                desc_map.setdefault(pdesc, []).append(page_url)
            else:
                missing_desc_urls.append(page_url)
        except requests.RequestException:
            continue

    duplicate_titles = sum(len(urls) - 1 for urls in title_map.values() if len(urls) > 1)
    duplicate_descs = sum(len(urls) - 1 for urls in desc_map.values() if len(urls) > 1)
    clean_url_pct = (
        round((clean_url_hits / crawled_pages) * 100, 1)
        if crawled_pages > 0
        else (100.0 if _is_clean_url(final_url) else 0.0)
    )

    seo_data = omit_none(
        {
            "url": final_url,
            "lighthouse_seo_score": lighthouse_seo_score,
            "http_status": http_status,
            "redirect_count": redirect_count,
            "https_available": https_available,
            "ssl_valid": ssl_valid,
            "ssl_expiry_days": ssl_expiry_days,
            "page_title": title_text,
            "page_title_length": title_length,
            "meta_description": meta_desc,
            "meta_description_length": meta_desc_len,
            "h1_count": h1_count,
            "h2_count": h2_count,
            "h3_count": h3_count,
            "missing_h1": missing_h1,
            "canonical_url": canonical_url,
            "robots_txt_available": robots_txt_available,
            "sitemap_available": sitemap_available,
            "sitemap_url_count": sitemap_url_count,
            "crawlable_page_count": crawlable_page_count,
            "indexable": indexable,
            "internal_link_count": len(internal_links),
            "external_link_count": len(external_links),
            "broken_link_count": broken_link_count,
            "broken_links": broken_links_detail if broken_links_detail else None,
            "broken_image_count": broken_image_count,
            "broken_images": broken_images_detail if broken_images_detail else None,
            "image_count": image_count,
            "image_alt_coverage": image_alt_coverage,
            "images_missing_alt_urls": images_missing_alt_urls if images_missing_alt_urls else None,
            "schema_org_present": schema_org_present,
            "schema_org_types": schema_types if schema_types else None,
            "open_graph_present": open_graph_present,
            "open_graph_tags_count": len(og_tags),
            "twitter_card_present": twitter_card_present,
            "twitter_card_type": twitter_card_type,
            "mobile_viewport": mobile_viewport,
            "crawled_pages_count": crawled_pages if crawled_pages > 0 else None,
            "duplicate_page_titles": duplicate_titles if crawled_pages > 0 else None,
            "duplicate_meta_descriptions": duplicate_descs if crawled_pages > 0 else None,
            "missing_meta_descriptions": len(missing_desc_urls) if crawled_pages > 0 else None,
            "missing_meta_description_urls": missing_desc_urls[:25] if missing_desc_urls else None,
            "clean_url_percentage": clean_url_pct,
        }
    )
    logger.info(
        "[seo] Collected OK (status=%s, crawled=%s, sitemap_urls=%s)",
        http_status,
        crawled_pages,
        sitemap_url_count,
    )
    return seo_data


# ---------------------------------------------------------------------------
# 7. Press & Media Mentions Collector (Public Google News RSS)
# ---------------------------------------------------------------------------


def collect_media_mentions(
    query: str = '"Centre for Wildlife Studies"',
    max_items: int = 20,
) -> dict[str, Any] | None:
    """Collect recent press & news mentions via public Google News RSS."""
    rss_url = "https://news.google.com/rss/search"
    resp = request_with_retry(
        "GET",
        rss_url,
        params={"q": query, "hl": "en-IN", "gl": "IN", "ceid": "IN:en"},
        headers=BROWSER_HEADERS,
    )
    if resp.status_code != 200 or not resp.text.strip():
        logger.warning("[media_mentions] Google News RSS returned %s", resp.status_code)
        return None

    soup = BeautifulSoup(resp.text, "xml")
    raw_items = soup.find_all("item")
    parsed_mentions: list[dict[str, Any]] = []

    for item in raw_items:
        title_el = item.find("title")
        link_el = item.find("link")
        pub_el = item.find("pubDate")
        src_el = item.find("source")

        title = title_el.get_text(strip=True) if title_el else ""
        url = link_el.get_text(strip=True) if link_el else ""
        source_name = src_el.get_text(strip=True) if src_el else None
        published_iso = None
        if pub_el and pub_el.get_text(strip=True):
            try:
                dt = parsedate_to_datetime(pub_el.get_text(strip=True))
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                published_iso = dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
            except (TypeError, ValueError):
                pass

        if title and url:
            parsed_mentions.append(
                omit_none(
                    {
                        "title": title,
                        "url": url,
                        "publisher": source_name,
                        "published_at": published_iso,
                    }
                )
            )

    if not parsed_mentions:
        return None

    parsed_mentions.sort(
        key=lambda m: parse_iso_datetime(m.get("published_at"))
        or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )
    top_mentions = parsed_mentions[:max_items]
    cur_ym = current_ist_month()
    month_mentions = sum(1 for m in parsed_mentions if is_in_month(m.get("published_at"), cur_ym))

    pub_counts: dict[str, int] = {}
    for m in top_mentions:
        pub = m.get("publisher")
        if pub:
            pub_counts[pub] = pub_counts.get(pub, 0) + 1
    top_publishers = [
        {"publisher": k, "count": v}
        for k, v in sorted(pub_counts.items(), key=lambda kv: kv[1], reverse=True)[:10]
    ]

    result = omit_none(
        {
            "query": query,
            "total_mentions_found": len(parsed_mentions),
            "current_month_mentions": month_mentions,
            "unique_publishers_count": len(pub_counts),
            "top_publishers": top_publishers if top_publishers else None,
            "mentions": top_mentions,
        }
    )
    logger.info(
        "[media_mentions] Collected OK (total=%s, this_month=%s, recent=%s)",
        len(parsed_mentions),
        month_mentions,
        len(top_mentions),
    )
    return result


def build_health_alerts(sources: dict[str, Any]) -> list[dict[str, str]]:
    """Generate actionable website & SSL health alerts from collected data."""
    alerts: list[dict[str, str]] = []
    seo = sources.get("seo")
    if seo:
        http_status = seo.get("http_status")
        if http_status is not None and not (200 <= http_status < 300):
            alerts.append(
                {
                    "severity": "critical",
                    "code": "http_status",
                    "message": f"cwsindia.org returned HTTP {http_status}.",
                }
            )
        if seo.get("ssl_valid") is False:
            alerts.append(
                {
                    "severity": "critical",
                    "code": "ssl_invalid",
                    "message": "SSL certificate validation failed for cwsindia.org.",
                }
            )
        expiry = seo.get("ssl_expiry_days")
        if expiry is not None and expiry <= 45:
            alerts.append(
                {
                    "severity": "critical" if expiry <= 14 else "warning",
                    "code": "ssl_expiry",
                    "message": f"SSL certificate expires in {expiry} days — schedule renewal.",
                }
            )
        if (seo.get("broken_link_count") or 0) > 0:
            alerts.append(
                {
                    "severity": "warning",
                    "code": "broken_links",
                    "message": f"{seo['broken_link_count']} broken link(s) detected on homepage.",
                }
            )
        if (seo.get("broken_image_count") or 0) > 0:
            alerts.append(
                {
                    "severity": "warning",
                    "code": "broken_images",
                    "message": f"{seo['broken_image_count']} broken image(s) detected on homepage.",
                }
            )
        if seo.get("missing_h1") is True:
            alerts.append(
                {
                    "severity": "warning",
                    "code": "missing_h1",
                    "message": "Homepage is missing a primary <h1> heading.",
                }
            )
        alt_cov = seo.get("image_alt_coverage")
        if alt_cov is not None and alt_cov < 50:
            alerts.append(
                {
                    "severity": "warning",
                    "code": "low_alt_coverage",
                    "message": f"Homepage image alt text coverage is low ({alt_cov}%).",
                }
            )

    perf = sources.get("performance")
    if perf:
        mob = perf.get("mobile_performance_score")
        if mob is not None and mob < 50:
            alerts.append(
                {
                    "severity": "warning",
                    "code": "low_mobile_perf",
                    "message": f"Mobile Lighthouse Performance score is low ({mob}/100).",
                }
            )

    return alerts


# ---------------------------------------------------------------------------
# History & Growth Tracking + Overall Aggregation
# ---------------------------------------------------------------------------


def _extract_snapshot_summary(sources: dict[str, Any]) -> dict[str, Any]:
    """Extract compact numeric metrics from succeeded sources for history.json."""
    snap: dict[str, Any] = {}
    for plat in ("youtube", "instagram", "linkedin"):
        p = sources.get(plat)
        if p and not p.get("stale"):
            snap[plat] = omit_none(
                {
                    "followers": p.get("followers"),
                    "total_views": p.get("total_views"),
                    "avg_interactions": p.get("avg_interactions"),
                    "engagement_rate": p.get("engagement_rate"),
                }
            )
    gr = sources.get("google_reviews")
    if gr and not gr.get("stale"):
        snap["google_reviews"] = omit_none(
            {
                "rating": gr.get("rating"),
                "total_reviews": gr.get("total_reviews"),
            }
        )
    return omit_none(snap)


def apply_history_and_growth(
    sources: dict[str, Any],
    history: dict[str, Any],
    today_date: str,
    collected_at: str,
) -> dict[str, Any]:
    """
    Update history.json with today's freshly collected snapshots and attach
    growth metrics ONLY when >= 2 daily snapshots exist for a given source.
    """
    snapshots: list[dict[str, Any]] = list(history.get("snapshots") or [])
    today_snap = _extract_snapshot_summary(sources)

    if today_snap:
        existing_idx = next(
            (i for i, s in enumerate(snapshots) if s.get("date") == today_date), None
        )
        entry = {"date": today_date, "collected_at": collected_at, **today_snap}
        if existing_idx is not None:
            # Merge so previously succeeded sources earlier today aren't erased
            merged = dict(snapshots[existing_idx])
            merged.update(entry)
            snapshots[existing_idx] = merged
        else:
            snapshots.append(entry)
        snapshots.sort(key=lambda s: s.get("date", ""))

    # Compute growth metrics for social platforms with >= 2 snapshots
    for plat in ("youtube", "instagram", "linkedin"):
        if plat not in sources:
            continue
        plat_series = [
            {"date": s["date"], **s[plat]}
            for s in snapshots
            if isinstance(s.get(plat), dict) and s.get("date")
        ]
        if len(plat_series) < 2:
            continue

        prev, curr = plat_series[-2], plat_series[-1]
        if curr.get("followers") is not None and prev.get("followers") is not None:
            diff = curr["followers"] - prev["followers"]
            sources[plat]["follower_growth"] = diff
            if prev["followers"] > 0:
                sources[plat]["follower_growth_rate"] = round(
                    (diff / prev["followers"]) * 100, 2
                )

        if (
            curr.get("total_views") is not None
            and prev.get("total_views") is not None
            and prev["total_views"] > 0
        ):
            sources[plat]["view_growth_rate"] = round(
                ((curr["total_views"] - prev["total_views"]) / prev["total_views"]) * 100,
                2,
            )

        if (
            curr.get("avg_interactions") is not None
            and prev.get("avg_interactions") is not None
            and prev["avg_interactions"] > 0
        ):
            sources[plat]["engagement_growth_rate"] = round(
                (
                    (curr["avg_interactions"] - prev["avg_interactions"])
                    / prev["avg_interactions"]
                )
                * 100,
                2,
            )

        sources[plat]["history_series"] = plat_series[-30:]

    # Compute growth metrics for Google Reviews with >= 2 snapshots
    if "google_reviews" in sources:
        gr_series = [
            {"date": s["date"], **s["google_reviews"]}
            for s in snapshots
            if isinstance(s.get("google_reviews"), dict) and s.get("date")
        ]
        if len(gr_series) >= 2:
            prev, curr = gr_series[-2], gr_series[-1]
            if curr.get("total_reviews") is not None and prev.get("total_reviews") is not None:
                sources["google_reviews"]["review_count_growth"] = (
                    curr["total_reviews"] - prev["total_reviews"]
                )
            if curr.get("rating") is not None and prev.get("rating") is not None:
                sources["google_reviews"]["rating_trend"] = round(
                    curr["rating"] - prev["rating"], 2
                )
            sources["google_reviews"]["history_series"] = gr_series[-30:]

    # Accumulate and archive monthly posts & metrics (keyed by YYYY-MM)
    target_month = today_date[:7]
    monthly_archives: dict[str, Any] = dict(history.get("monthly_archives") or {})
    prev_month_entry = dict(monthly_archives.get(target_month) or {})
    prev_month_sources = dict(prev_month_entry.get("sources") or {})
    new_month_sources: dict[str, Any] = {}

    for plat in ("youtube", "instagram", "linkedin"):
        src = sources.get(plat)
        if not src:
            if plat in prev_month_sources:
                new_month_sources[plat] = prev_month_sources[plat]
            continue

        raw_candidates = src.pop("_all_scanned_posts", None)
        if raw_candidates is None:
            raw_candidates = src.get("recent_posts") or []

        fresh_month_posts = [
            p for p in raw_candidates if is_in_month(p.get("published_at"), target_month)
        ]
        prior_month_posts = (prev_month_sources.get(plat) or {}).get("recent_posts") or []
        prior_month_posts = [
            p for p in prior_month_posts if is_in_month(p.get("published_at"), target_month)
        ]
        merged_month_posts = merge_posts_by_id(prior_month_posts, fresh_month_posts)

        monthly_payload = compute_social_metrics(
            merged_month_posts,
            followers=src.get("followers"),
            following=src.get("following"),
            total_posts=src.get("total_posts"),
            max_posts=None,
            extra={
                "platform": plat,
                "label": src.get("label", plat.title()),
                "profile_url": src.get("profile_url"),
                "handle": src.get("handle"),
                "channel_title": src.get("channel_title"),
                "channel_total_views": src.get("channel_total_views"),
                "source_mode": src.get("source_mode"),
                "month": target_month,
                "month_label": month_label(target_month),
                "follower_growth": src.get("follower_growth"),
                "follower_growth_rate": src.get("follower_growth_rate"),
                "view_growth_rate": src.get("view_growth_rate"),
                "engagement_growth_rate": src.get("engagement_growth_rate"),
                "history_series": src.get("history_series"),
            },
        )
        if not merged_month_posts:
            monthly_payload["recent_posts_count"] = 0
            monthly_payload["recent_posts"] = []

        src["monthly"] = monthly_payload
        new_month_sources[plat] = monthly_payload

    if new_month_sources or "google_reviews" in sources:
        month_overall = build_overall_summary(
            {**new_month_sources, **({"google_reviews": sources["google_reviews"]} if "google_reviews" in sources else {})}
        )
        monthly_archives[target_month] = omit_none(
            {
                "month": target_month,
                "label": month_label(target_month),
                "updated_at": collected_at,
                "overall": month_overall,
                "sources": new_month_sources,
                "google_reviews": sources.get("google_reviews"),
            }
        )

    return omit_none({"snapshots": snapshots, "monthly_archives": monthly_archives})


def build_overall_summary(sources: dict[str, Any]) -> dict[str, Any] | None:
    """Aggregate available social platforms and Google Reviews into Overall summary."""
    social_keys = [k for k in ("youtube", "instagram", "linkedin") if k in sources]
    gr = sources.get("google_reviews")

    if not social_keys and not gr:
        return None

    overall: dict[str, Any] = {"active_platforms": social_keys}

    follower_entries = [
        (k, sources[k].get("label", k.title()), sources[k]["followers"])
        for k in social_keys
        if sources[k].get("followers") is not None
    ]
    if follower_entries:
        combined = sum(f for _, _, f in follower_entries)
        overall["combined_followers"] = combined
        overall["platform_audience_distribution"] = [
            {
                "platform": k,
                "label": lbl,
                "followers": f,
                "share_pct": round((f / combined) * 100, 1) if combined > 0 else 0.0,
            }
            for k, lbl, f in follower_entries
        ]

    post_counts = [
        sources[k]["total_posts"]
        for k in social_keys
        if sources[k].get("total_posts") is not None
    ]
    if post_counts:
        overall["total_published_posts"] = sum(post_counts)

    for field in (
        "total_likes",
        "total_comments",
        "total_shares",
        "total_views",
        "total_interactions",
    ):
        vals = [sources[k][field] for k in social_keys if sources[k].get(field) is not None]
        if vals:
            overall[field] = sum(vals)

    eng_rates = [
        sources[k]["engagement_rate"]
        for k in social_keys
        if sources[k].get("engagement_rate") is not None
    ]
    if eng_rates:
        overall["avg_engagement_rate"] = round(sum(eng_rates) / len(eng_rates), 2)

    avg_ints = [
        sources[k]["avg_interactions"]
        for k in social_keys
        if sources[k].get("avg_interactions") is not None
    ]
    if avg_ints:
        overall["avg_interactions_per_post"] = round(sum(avg_ints) / len(avg_ints), 2)

    comparison = []
    for k in social_keys:
        p = sources[k]
        entry = omit_none(
            {
                "platform": k,
                "label": p.get("label", k.title()),
                "followers": p.get("followers"),
                "engagement_rate": p.get("engagement_rate"),
                "avg_interactions": p.get("avg_interactions"),
                "total_interactions": p.get("total_interactions"),
            }
        )
        if len(entry) > 2:
            comparison.append(entry)
    if comparison:
        overall["platform_engagement_comparison"] = comparison

    if gr:
        overall["google_reviews_summary"] = omit_none(
            {
                "rating": gr.get("rating"),
                "total_reviews": gr.get("total_reviews"),
                "review_count_growth": gr.get("review_count_growth"),
                "rating_trend": gr.get("rating_trend"),
            }
        )

    return omit_none(overall)


# ---------------------------------------------------------------------------
# Orchestration
# ---------------------------------------------------------------------------


def run_collection(
    data_path: Path = DATA_FILE,
    history_path: Path = HISTORY_FILE,
    max_crawl_urls: int = MAX_SITEMAP_CRAWL_URLS,
    crawl_delay: float = 1.0,
) -> dict[str, Any]:
    """Run all collectors safely, preserve prior successful data on failure, and write JSON."""
    now_utc = datetime.now(timezone.utc)
    now_ist = now_utc.astimezone(IST)
    collected_at = now_utc.isoformat().replace("+00:00", "Z")
    today_date = now_ist.strftime("%Y-%m-%d")

    prev_data = load_json_safe(data_path, {})
    prev_sources = prev_data.get("sources", {}) if isinstance(prev_data, dict) else {}
    history = load_json_safe(history_path, {"snapshots": []})

    new_sources: dict[str, Any] = {}
    collection_status: dict[str, str] = {}

    # 1. Performance first (returns Lighthouse SEO score too)
    perf_data = None
    lighthouse_seo_score = None
    try:
        perf_data, lighthouse_seo_score = collect_performance()
    except Exception as exc:
        logger.error("[performance] Unhandled error: %s", exc)

    # 2. Independent collectors
    collectors = {
        "youtube": collect_youtube,
        "instagram": collect_instagram,
        "linkedin": collect_linkedin,
        "google_reviews": collect_google_reviews,
        "media_mentions": collect_media_mentions,
        "seo": lambda: collect_seo(
            lighthouse_seo_score=lighthouse_seo_score,
            max_crawl_urls=max_crawl_urls,
            crawl_delay=crawl_delay,
        ),
        "performance": lambda: perf_data,
    }

    for name, fn in collectors.items():
        fresh = None
        try:
            fresh = fn()
        except Exception as exc:
            logger.error("[%s] Collector failed: %s", name, exc)

        if fresh:
            fresh["collected_at"] = collected_at
            fresh["stale"] = False
            new_sources[name] = fresh
            collection_status[name] = "ok"
        elif name in prev_sources:
            cached = dict(prev_sources[name])
            cached["stale"] = True
            new_sources[name] = cached
            collection_status[name] = "cached_previous"
            logger.warning("[%s] Using last successful cached snapshot.", name)
        else:
            collection_status[name] = "unavailable"
            logger.warning("[%s] Unavailable and no previous snapshot; omitted.", name)

    updated_history = apply_history_and_growth(
        new_sources, history, today_date=today_date, collected_at=collected_at
    )
    overall = build_overall_summary(new_sources)
    current_month = today_date[:7]
    overall_monthly = (
        (updated_history.get("monthly_archives") or {})
        .get(current_month, {})
        .get("overall")
    )
    alerts = build_health_alerts(new_sources)

    output = omit_none(
        {
            "organization": "Centre for Wildlife Studies (CWS)",
            "location": "Bengaluru, India",
            "last_refreshed": collected_at,
            "collection_date_ist": today_date,
            "current_month": current_month,
            "current_month_label": month_label(current_month),
            "collection_status": collection_status,
            "alerts": alerts if alerts else None,
            "overall": overall,
            "overall_monthly": overall_monthly,
            "sources": new_sources,
        }
    )

    save_json(data_path, output)
    save_json(history_path, updated_history)
    logger.info("Collection complete. Status: %s", collection_status)
    return output


if __name__ == "__main__":
    run_collection()
