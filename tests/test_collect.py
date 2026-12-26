"""Unit tests for collect.py metric calculations, history gating, and hide-if-unavailable logic."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

# Ensure project root is importable
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import collect  # noqa: E402


def test_omit_none_strips_nulls_and_keeps_valid_zeros():
    raw = {
        "a": 0,
        "b": False,
        "c": None,
        "nested": {"x": 10, "y": None},
        "items": [{"k": 0, "drop": None}, None],
    }
    cleaned = collect.omit_none(raw)
    assert cleaned == {
        "a": 0,
        "b": False,
        "nested": {"x": 10},
        "items": [{"k": 0}],
    }
    assert "c" not in cleaned
    assert "y" not in cleaned["nested"]


def test_compute_social_metrics_full_and_partial():
    posts = [
        {
            "id": "1",
            "title": "Post 1",
            "published_at": "2026-12-01T10:00:00Z",
            "content_type": "video",
            "likes": 100,
            "comments": 20,
            "shares": 10,
            "views": 1000,
        },
        {
            "id": "2",
            "title": "Post 2",
            "published_at": "2026-12-08T10:00:00Z",
            "content_type": "image",
            "likes": 50,
            "comments": 10,
            "shares": 0,
            "views": None,
        },
    ]
    res = collect.compute_social_metrics(
        posts, followers=1000, following=50, total_posts=200
    )

    assert res["followers"] == 1000
    assert res["following"] == 50
    assert res["total_posts"] == 200
    assert res["total_likes"] == 150
    assert res["total_comments"] == 30
    assert res["total_shares"] == 10
    assert res["total_views"] == 1000
    assert res["total_interactions"] == 190
    assert res["avg_likes"] == 75.0
    assert res["avg_interactions"] == 95.0
    assert res["engagement_rate"] == 9.5
    assert res["posting_frequency"] == 2.0  # 2 posts across 7 days = 2/wk
    assert res["best_post"]["id"] == "1"
    assert res["lowest_post"]["id"] == "2"
    assert res["content_type_distribution"] == {"video": 1, "image": 1}


def test_compute_social_metrics_omits_unavailable_fields():
    # No shares, no views, only 1 post -> lowest_post & posting_frequency omitted
    posts = [
        {
            "id": "only",
            "title": "Single post",
            "published_at": "2026-12-10T10:00:00Z",
            "content_type": "image",
            "likes": 40,
            "comments": 5,
            "shares": None,
            "views": None,
        }
    ]
    res = collect.compute_social_metrics(posts, followers=500)
    assert "total_shares" not in res
    assert "avg_shares" not in res
    assert "total_views" not in res
    assert "avg_views" not in res
    assert "following" not in res
    assert "lowest_post" not in res
    assert "posting_frequency" not in res
    assert res["best_post"]["id"] == "only"
    assert res["engagement_rate"] == 9.0


def test_history_growth_requires_two_snapshots():
    sources_day1 = {
        "instagram": {
            "followers": 1000,
            "total_views": 5000,
            "avg_interactions": 100.0,
            "engagement_rate": 10.0,
        },
        "google_reviews": {"rating": 4.5, "total_reviews": 100},
    }
    history = collect.apply_history_and_growth(
        sources_day1, {"snapshots": []}, "2026-12-14", "2026-12-14T00:30:00Z"
    )
    assert len(history["snapshots"]) == 1
    assert "follower_growth" not in sources_day1["instagram"]
    assert "review_count_growth" not in sources_day1["google_reviews"]

    # Day 2 snapshot -> growth metrics appear
    sources_day2 = {
        "instagram": {
            "followers": 1100,
            "total_views": 6000,
            "avg_interactions": 125.0,
            "engagement_rate": 11.36,
        },
        "google_reviews": {"rating": 4.6, "total_reviews": 104},
    }
    history = collect.apply_history_and_growth(
        sources_day2, history, "2026-12-15", "2026-12-15T00:30:00Z"
    )
    assert len(history["snapshots"]) == 2
    assert sources_day2["instagram"]["follower_growth"] == 100
    assert sources_day2["instagram"]["follower_growth_rate"] == 10.0
    assert sources_day2["instagram"]["view_growth_rate"] == 20.0
    assert sources_day2["instagram"]["engagement_growth_rate"] == 25.0
    assert sources_day2["google_reviews"]["review_count_growth"] == 4
    assert sources_day2["google_reviews"]["rating_trend"] == 0.1


def test_build_overall_summary_excludes_missing_platforms():
    sources = {
        "instagram": {
            "label": "Instagram",
            "followers": 30000,
            "total_interactions": 3000,
            "avg_interactions": 300.0,
            "engagement_rate": 1.0,
        },
        "linkedin": {
            "label": "LinkedIn",
            "followers": 10000,
            "total_interactions": 500,
            "avg_interactions": 50.0,
            "engagement_rate": 0.5,
        },
    }
    overall = collect.build_overall_summary(sources)
    assert overall["active_platforms"] == ["instagram", "linkedin"]
    assert overall["combined_followers"] == 40000
    assert "total_shares" not in overall
    assert "google_reviews_summary" not in overall
    assert collect.build_overall_summary({}) is None


def _mock_resp(status_code: int, payload: dict | list):
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = payload
    resp.text = json.dumps(payload)
    resp.headers = {}
    return resp


def test_collect_youtube_mocked():
    ch_payload = {
        "items": [
            {
                "snippet": {"title": "CWS India"},
                "statistics": {
                    "subscriberCount": "5000",
                    "videoCount": "120",
                    "viewCount": "250000",
                    "hiddenSubscriberCount": False,
                },
                "contentDetails": {"relatedPlaylists": {"uploads": "UU123"}},
            }
        ]
    }
    pl_payload = {
        "items": [
            {"contentDetails": {"videoId": "vid1"}},
            {"contentDetails": {"videoId": "vid2"}},
        ]
    }
    vid_payload = {
        "items": [
            {
                "id": "vid1",
                "snippet": {
                    "title": "Tiger Short #shorts",
                    "description": "",
                    "publishedAt": "2026-12-10T10:00:00Z",
                },
                "statistics": {"likeCount": "100", "commentCount": "10", "viewCount": "1500"},
                "contentDetails": {"duration": "PT45S"},
            },
            {
                "id": "vid2",
                "snippet": {
                    "title": "Conservation Documentary",
                    "description": "Full film",
                    "publishedAt": "2026-12-03T10:00:00Z",
                },
                "statistics": {"likeCount": "200", "commentCount": "20", "viewCount": "3500"},
                "contentDetails": {"duration": "PT5M12S"},
            },
        ]
    }

    with patch.object(
        collect,
        "request_with_retry",
        side_effect=[
            _mock_resp(200, ch_payload),
            _mock_resp(200, pl_payload),
            _mock_resp(200, vid_payload),
        ],
    ):
        yt = collect.collect_youtube(api_key="fake-key")

    assert yt["followers"] == 5000
    assert yt["total_posts"] == 120
    assert yt["total_views"] == 5000
    assert yt["total_interactions"] == 330
    assert yt["content_type_distribution"] == {"short": 1, "video": 1}
    assert "following" not in yt
    assert "total_shares" not in yt


def test_collect_google_reviews_and_psi_inp_omission():
    assert collect.collect_google_reviews(api_key="", place_id="") is None

    gr_payload = {
        "displayName": {"text": "Centre for Wildlife Studies"},
        "rating": 4.7,
        "userRatingCount": 88,
        "googleMapsUri": "https://maps.google.com/?cid=123",
    }
    with patch.object(collect, "request_with_retry", return_value=_mock_resp(200, gr_payload)):
        gr = collect.collect_google_reviews(api_key="k", place_id="pid")
    assert gr["rating"] == 4.7
    assert gr["total_reviews"] == 88

    psi_mobile_no_inp = {
        "loadingExperience": {"metrics": {}},
        "lighthouseResult": {
            "categories": {
                "performance": {"score": 0.72},
                "accessibility": {"score": 0.91},
                "best-practices": {"score": 0.96},
                "seo": {"score": 0.92},
            },
            "audits": {
                "first-contentful-paint": {"numericValue": 1800},
                "largest-contentful-paint": {"numericValue": 2900},
                "cumulative-layout-shift": {"numericValue": 0.04},
                "total-blocking-time": {"numericValue": 150},
                "server-response-time": {"numericValue": 420},
                "speed-index": {"numericValue": 2500},
                "total-byte-weight": {"numericValue": 1048576},
                "resource-summary": {
                    "details": {
                        "items": [
                            {"resourceType": "total", "requestCount": 42},
                            {"resourceType": "script", "transferSize": 250000},
                        ]
                    }
                },
            },
        },
    }
    with patch.object(
        collect,
        "request_with_retry",
        side_effect=[_mock_resp(200, psi_mobile_no_inp), _mock_resp(429, {})],
    ):
        perf, seo_score = collect.collect_performance(api_key="k")

    assert perf["mobile_performance_score"] == 72.0
    assert "desktop_performance_score" not in perf
    assert "inp_ms" not in perf  # Must be omitted when field data is absent
    assert seo_score == 92.0


def test_run_collection_preserves_previous_and_hides_never_succeeded(tmp_path):
    data_path = tmp_path / "data.json"
    history_path = tmp_path / "history.json"

    # Seed prior snapshot where youtube succeeded, linkedin never existed
    data_path.write_text(
        json.dumps(
            {
                "sources": {
                    "youtube": {
                        "platform": "youtube",
                        "label": "YouTube",
                        "followers": 2100,
                        "collected_at": "2026-12-14T00:30:00Z",
                    }
                }
            }
        ),
        encoding="utf-8",
    )

    with (
        patch.object(collect, "collect_performance", return_value=(None, None)),
        patch.object(collect, "collect_youtube", return_value=None),  # fails today
        patch.object(collect, "collect_linkedin", return_value=None),  # never succeeded
        patch.object(
            collect,
            "collect_instagram",
            return_value={
                "platform": "instagram",
                "label": "Instagram",
                "followers": 39000,
            },
        ),
        patch.object(collect, "collect_google_reviews", return_value=None),
        patch.object(collect, "collect_seo", return_value=None),
    ):
        out = collect.run_collection(
            data_path=data_path, history_path=history_path, max_crawl_urls=0, crawl_delay=0
        )

    assert out["sources"]["youtube"]["stale"] is True
    assert out["sources"]["youtube"]["followers"] == 2100
    assert out["sources"]["instagram"]["stale"] is False
    assert "linkedin" not in out["sources"]
    assert "seo" not in out["sources"]
    assert out["collection_status"]["youtube"] == "cached_previous"
    assert out["collection_status"]["linkedin"] == "unavailable"


def test_collect_youtube_public_rss_fallback():
    html_mock = MagicMock()
    html_mock.status_code = 200
    html_mock.text = '<html>"externalId":"UCtest123" 2.57K subscribers 170 videos</html>'

    rss_mock = MagicMock()
    rss_mock.status_code = 200
    rss_mock.text = """<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
      <author><name>Centre for Wildlife Studies</name></author>
      <entry>
        <yt:videoId>abc123</yt:videoId>
        <title>Wildlife Film</title>
        <published>2026-12-01T10:00:00+00:00</published>
        <media:group>
          <media:thumbnail url="https://i.ytimg.com/vi/abc123/hqdefault.jpg"/>
          <media:community>
            <media:starRating count="12"/>
            <media:statistics views="450"/>
          </media:community>
        </media:group>
      </entry>
    </feed>"""

    with patch.object(collect, "request_with_retry", side_effect=[html_mock, rss_mock]):
        yt = collect.collect_youtube(api_key="")

    assert yt["followers"] == 2570
    assert yt["total_posts"] == 170
    assert yt["source_mode"] == "public_rss"
    assert yt["recent_posts"][0]["thumbnail_url"] == "https://i.ytimg.com/vi/abc123/hqdefault.jpg"
    assert yt["total_views"] == 450
    assert yt["total_likes"] == 12


def test_parse_linkedin_public_html():
    fake_li = """
    <html>
      <head>
        <meta name="description" content="Centre for Wildlife Studies | 55,118 followers on LinkedIn." />
      </head>
      <body>
        <article class="main-feed-activity-card" data-activity-urn="urn:li:activity:7538558339010592768">
          <p class="attributed-text-segment-list__content">Protecting India's tiger corridors through community science.</p>
          <time>4h</time>
          <img src="https://media.licdn.com/dms/image/v2/post1.jpg" />
          <a data-test-id="social-actions__reactions" data-num-reactions="48">48</a>
          <a data-test-id="social-actions__comments" data-num-comments="6">6 Comments</a>
        </article>
      </body>
    </html>
    """
    resp = MagicMock()
    resp.status_code = 200
    resp.text = fake_li

    with patch.object(collect, "request_with_retry", return_value=resp):
        li = collect.collect_linkedin("cwsindia")

    assert li["followers"] == 55118
    assert li["total_likes"] == 48
    assert li["total_comments"] == 6
    assert li["total_interactions"] == 54
    assert li["recent_posts"][0]["thumbnail_url"] == "https://media.licdn.com/dms/image/v2/post1.jpg"
    assert li["recent_posts"][0]["content_type"] == "image"


def test_monthly_accumulation_and_cross_month_archive():
    # Day 1 in Dec 2026: posts p1 and p2
    sources_dec_1 = {
        "linkedin": {
            "platform": "linkedin",
            "label": "LinkedIn",
            "followers": 55000,
            "recent_posts": [
                {"id": "p2", "title": "Dec 2", "published_at": "2026-12-02T10:00:00Z", "likes": 10, "comments": 1},
                {"id": "p1", "title": "Dec 1", "published_at": "2026-12-01T10:00:00Z", "likes": 5, "comments": 0},
            ],
            "_all_scanned_posts": [
                {"id": "p2", "title": "Dec 2", "published_at": "2026-12-02T10:00:00Z", "likes": 10, "comments": 1},
                {"id": "p1", "title": "Dec 1", "published_at": "2026-12-01T10:00:00Z", "likes": 5, "comments": 0},
                {"id": "nov", "title": "Nov", "published_at": "2026-11-28T10:00:00Z", "likes": 99, "comments": 9},
            ],
        }
    }
    hist = collect.apply_history_and_growth(
        sources_dec_1, {"snapshots": []}, "2026-12-10", "2026-12-10T00:30:00Z"
    )
    dec_li = sources_dec_1["linkedin"]["monthly"]
    assert dec_li["recent_posts_count"] == 2  # Nov excluded
    assert dec_li["total_likes"] == 15

    # Day 2 in Dec 2026: p1 scrolled off feed, p2 updated + p3 added -> p1 preserved!
    sources_dec_2 = {
        "linkedin": {
            "platform": "linkedin",
            "label": "LinkedIn",
            "followers": 55200,
            "recent_posts": [
                {"id": "p3", "title": "Dec 15", "published_at": "2026-12-15T10:00:00Z", "likes": 20, "comments": 2},
                {"id": "p2", "title": "Dec 2", "published_at": "2026-12-02T10:00:00Z", "likes": 12, "comments": 1},
            ],
        }
    }
    hist = collect.apply_history_and_growth(
        sources_dec_2, hist, "2026-12-15", "2026-12-15T00:30:00Z"
    )
    dec_li_2 = sources_dec_2["linkedin"]["monthly"]
    assert dec_li_2["recent_posts_count"] == 3  # p1 + p2 + p3 accumulated
    assert dec_li_2["total_likes"] == 37  # 5 + 12 + 20

    # New month Jan 2027: Dec 2026 stays archived forever in history.json
    sources_jan = {
        "linkedin": {
            "platform": "linkedin",
            "label": "LinkedIn",
            "followers": 56000,
            "recent_posts": [
                {"id": "j1", "title": "Jan 2", "published_at": "2027-01-02T10:00:00Z", "likes": 30, "comments": 3},
            ],
        }
    }
    hist = collect.apply_history_and_growth(
        sources_jan, hist, "2027-01-02", "2027-01-02T00:30:00Z"
    )
    assert "2026-12" in hist["monthly_archives"]
    assert hist["monthly_archives"]["2026-12"]["sources"]["linkedin"]["recent_posts_count"] == 3
    assert hist["monthly_archives"]["2027-01"]["sources"]["linkedin"]["recent_posts_count"] == 1


def test_topic_classification_media_mentions_and_alerts():
    posts = [
        {"id": "1", "title": "Wild Shaale school workshop", "published_at": "2026-12-10T10:00:00Z", "likes": 40, "comments": 4},
        {"id": "2", "title": "Tiger corridor research study", "published_at": "2026-12-11T10:00:00Z", "likes": 80, "comments": 10},
    ]
    res = collect.compute_social_metrics(posts, followers=1000)
    topics = {t["topic"]: t for t in res["topic_distribution"]}
    assert topics["Wild Shaale & Education"]["avg_interactions"] == 44.0
    assert topics["Tigers & Large Mammals"]["avg_interactions"] == 90.0

    rss_mock = MagicMock()
    rss_mock.status_code = 200
    rss_mock.text = """<?xml version="1.0" encoding="UTF-8"?>
    <rss><channel>
      <item>
        <title>CWS conservation study - The Hindu</title>
        <link>https://news.google.com/articles/1</link>
        <pubDate>Tue, 10 Dec 2026 07:00:00 GMT</pubDate>
        <source url="https://thehindu.com">The Hindu</source>
      </item>
    </channel></rss>"""
    with patch.object(collect, "request_with_retry", return_value=rss_mock):
        mm = collect.collect_media_mentions()
    assert mm["total_mentions_found"] == 1
    assert mm["unique_publishers_count"] == 1
    assert mm["mentions"][0]["publisher"] == "The Hindu"

    alerts = collect.build_health_alerts(
        {
            "seo": {
                "http_status": 200,
                "ssl_valid": True,
                "ssl_expiry_days": 10,
                "broken_link_count": 2,
                "missing_h1": True,
                "image_alt_coverage": 33.3,
            },
            "performance": {"mobile_performance_score": 42.0},
        }
    )
    codes = {a["code"]: a["severity"] for a in alerts}
    assert codes["ssl_expiry"] == "critical"
    assert codes["broken_links"] == "warning"
    assert codes["missing_h1"] == "warning"
    assert codes["low_alt_coverage"] == "warning"
    assert codes["low_mobile_perf"] == "warning"


def test_redact_keys_masks_url_api_keys(caplog):
    with caplog.at_level("WARNING", logger="cws_collector"):
        collect.logger.warning(
            "Request error for %s: failed with %s (raw body key=%s)",
            "https://www.googleapis.com/youtube/v3/channels?part=snippet&key=AIzaFakeSecret123",
            "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?key=AIzaAnother456&strategy=mobile",
            "AIzaSyDummyKeyForFilterTest1234567890",
        )

    assert len(caplog.records) == 1
    msg = caplog.records[0].getMessage()
    assert "AIzaFakeSecret123" not in msg
    assert "AIzaAnother456" not in msg
    assert "AIzaSyDummyKeyForFilterTest1234567890" not in msg
    assert "&key=REDACTED" in msg
    assert "?key=REDACTED&strategy=mobile" in msg
    assert "AIzaREDACTED" in msg


def test_check_ssl_certificate_uses_certifi_bundle():
    mock_ssock = MagicMock()
    mock_ssock.getpeercert.return_value = {"notAfter": "Dec 31 23:59:59 2030 GMT"}
    mock_ctx = MagicMock()
    mock_ctx.wrap_socket.return_value.__enter__.return_value = mock_ssock

    with (
        patch.object(collect.ssl, "create_default_context", return_value=mock_ctx) as ctx_fn,
        patch.object(collect.socket, "create_connection") as conn_fn,
    ):
        conn_fn.return_value.__enter__.return_value = MagicMock()
        valid, days = collect._check_ssl_certificate("cwsindia.org")

    assert valid is True
    assert isinstance(days, int) and days > 0
    ctx_fn.assert_called_once_with(cafile=collect.certifi.where())




