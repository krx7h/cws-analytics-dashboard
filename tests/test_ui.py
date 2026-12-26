"""Automated browser UI regression tests for the CWS Communication Dashboard."""

from __future__ import annotations

import functools
import http.server
import json
import socketserver
import threading
from pathlib import Path

import pytest

playwright_sync = pytest.importorskip("playwright.sync_api")
sync_playwright = playwright_sync.sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT_DIR / "docs"
CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        pass


@pytest.fixture(scope="module")
def dashboard_url():
    """Serve docs/ on an ephemeral localhost port for the test module."""
    handler = functools.partial(_QuietHandler, directory=str(DOCS_DIR))
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{port}/"
        finally:
            httpd.shutdown()


@pytest.fixture(scope="module")
def browser():
    """Launch headless Google Chrome via Playwright."""
    if not Path(CHROME_PATH).exists():
        pytest.skip(f"Google Chrome not found at {CHROME_PATH}")
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME_PATH, headless=True)
        yield b
        b.close()


@pytest.fixture()
def page(browser, dashboard_url):
    """Open a fresh context/page with clean localStorage and track console/local request errors."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    pg = ctx.new_page()
    pg_errors = []
    console_errors = []
    local_failures = []

    pg.on("pageerror", lambda err: pg_errors.append(str(err)))
    pg.on(
        "response",
        lambda resp: local_failures.append(f"{resp.status} {resp.url}") if resp.status >= 400 else None,
    )
    pg.on(
        "console",
        lambda msg: console_errors.append(msg.text)
        if msg.type == "error" and "cdnjs.cloudflare.com" not in msg.text
        else None,
    )
    pg.on(
        "requestfailed",
        lambda req: local_failures.append(req.url) if req.url.startswith("http://127.0.0.1") else None,
    )

    pg.goto(dashboard_url, wait_until="domcontentloaded")
    pg.wait_for_selector(".kpi-card", timeout=10000)

    yield pg, pg_errors, console_errors, local_failures
    ctx.close()


def test_overall_metrics_provenance_and_tooltips(page):
    pg, pg_errors, console_errors, local_failures = page
    data = json.loads((DOCS_DIR / "data.json").read_text(encoding="utf-8"))
    ov = data["overall"]

    # Verify KPI cards exist, match current data.json, and have source + Auto badges + Refreshed timestamps
    cards = pg.locator(".kpi-card")
    assert cards.count() >= 6
    text_all = pg.locator("#tab-panels").inner_text()
    assert f"{ov['combined_followers']:,}" in text_all
    assert f"{ov['total_published_posts']:,}" in text_all
    assert f"{ov['total_interactions']:,}" in text_all
    assert f"{ov['total_views']:,}" in text_all
    assert f"{ov['avg_interactions_per_post']:.1f}" in text_all
    assert f"{ov['avg_engagement_rate']:.2f}%" in text_all

    for i in range(cards.count()):
        card = cards.nth(i)
        assert card.locator(".source-badge.auto-badge").count() == 1
        assert "Auto" in card.locator(".source-badge").inner_text()
        assert "Refreshed:" in card.locator(".kpi-updated").inner_text()

    # Verify tooltip opens on clicking first info button
    pg.locator(".info-btn").first.click()
    tooltip = pg.locator("#metric-tooltip")
    assert tooltip.is_visible()
    assert len(pg.locator("#metric-tooltip-title").inner_text().strip()) > 0
    assert len(pg.locator("#metric-tooltip-body").inner_text().strip()) > 0

    assert not local_failures
    assert not pg_errors
    assert not console_errors


def test_sample_flow_open_tab_sync_and_csv_validation(page, tmp_path):
    pg, pg_errors, console_errors, local_failures = page

    # Load all missing samples from Overall
    pg.locator("#overall-load-all-samples").click()
    pg.wait_for_selector(".connected-card .sample-badge", timeout=5000)

    # Open Razorpay via connected card Open Tab button and verify #tab-bar aria-selected sync
    rp_card = pg.locator(".connected-card", has_text="Razorpay Donations")
    rp_card.locator(".connected-open-tab").click()

    rp_tab_btn = pg.locator("#tab-bar [role='tab']", has_text="Razorpay")
    overall_tab_btn = pg.locator("#tab-bar [role='tab']", has_text="Overall")
    assert rp_tab_btn.get_attribute("aria-selected") == "true"
    assert overall_tab_btn.get_attribute("aria-selected") == "false"

    # Verify sample banner, Sample badges, and 5 rows in sample table
    assert pg.locator(".sample-banner").is_visible()
    assert pg.locator(".kpi-card .sample-badge").count() == 8
    assert pg.locator("table tbody tr").count() == 5

    # Upload valid manual CSV and verify badge switches from Sample -> Manual
    manual_csv = tmp_path / "real_razorpay.csv"
    manual_csv.write_text(
        "id,created_at,amount,status,method,fee,tax,email\n"
        "pay_Man01,2026-12-20T10:00:00Z,4000,captured,upi,80,14.4,donor@example.org\n",
        encoding="utf-8",
    )
    pg.locator("#rp-csv-input").set_input_files(str(manual_csv))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    assert pg.locator(".sample-banner").count() == 0
    assert "Razorpay CSV · Manual" in pg.locator(".kpi-card .manual-badge").first.inner_text()
    assert "Uploaded:" in pg.locator(".kpi-card .kpi-updated").first.inner_text()

    # Upload malformed CSV and verify schema warning appears without crashing
    bad_csv = tmp_path / "bad.csv"
    bad_csv.write_text("foo,bar\n1,2\n", encoding="utf-8")
    pg.locator("#rp-csv-input").set_input_files(str(bad_csv))
    pg.wait_for_selector(".schema-warn-card", timeout=5000)
    assert "Column Mismatch" in pg.locator(".schema-warn-card").inner_text()

    assert not local_failures
    assert not pg_errors
    assert not console_errors


def test_responsive_viewports_no_clipping_or_overflow(page):
    pg, pg_errors, console_errors, local_failures = page
    viewports = [
        (1280, 800),
        (1024, 768),
        (768, 1024),
        (390, 844),
    ]
    for width, height in viewports:
        pg.set_viewport_size({"width": width, "height": height})
        pg.wait_for_timeout(150)
        overflow = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        assert overflow is False, f"Horizontal overflow at {width}x{height}"

        clipped = pg.evaluate(
            """() => {
                const issues = [];
                document.querySelectorAll('.kpi-card').forEach((card, idx) => {
                    const cr = card.getBoundingClientRect();
                    card.querySelectorAll('.info-btn, .source-badge').forEach((el) => {
                        const er = el.getBoundingClientRect();
                        if (er.right > cr.right + 1 || er.left < cr.left - 1) {
                            issues.push({ idx, cls: el.className, erRight: er.right, crRight: cr.right });
                        }
                    });
                });
                return issues;
            }"""
        )
        assert clipped == [], f"Clipped KPI badges/tooltips at {width}x{height}: {clipped}"

    assert not local_failures
    assert not pg_errors
    assert not console_errors


def test_printable_report_parity(page):
    pg, pg_errors, console_errors, local_failures = page
    pg.locator("#overall-load-all-samples").click()
    pg.wait_for_selector(".connected-card .sample-badge", timeout=5000)

    pg.locator("#generate-report-btn").click()
    report_shell = pg.locator("#report-shell")
    assert report_shell.is_visible()

    report_doc = pg.locator("#report-document")
    assert report_doc.locator(".report-kpi .auto-badge").count() > 0
    assert report_doc.locator(".report-kpi .sample-badge").count() > 0
    assert "Social Platforms · Auto" in report_doc.inner_text()
    assert "Razorpay CSV · Sample" in report_doc.inner_text()

    pg.locator("#close-report-btn").click()
    assert not report_shell.is_visible()

    assert not local_failures
    assert not pg_errors
    assert not console_errors


def test_no_donor_or_subscriber_pii_in_charts_dom_or_storage(page, tmp_path):
    pg, pg_errors, console_errors, local_failures = page

    # Upload Razorpay CSV with sensitive donor PII fields (stripped in-memory; never stored/charted)
    rp_csv = tmp_path / "synthetic_razorpay_pii.csv"
    rp_csv.write_text(
        "id,created_at,amount,status,method,fee,tax,email,name,phone,notes\n"
        "pay_Priv01,2026-12-02T10:00:00Z,2500,captured,upi,50,9,jane.donor@example.org,Jane SecretDonor,+919876543210,Home address note\n"
        "pay_Priv02,2026-12-05T12:00:00Z,5000,captured,card,100,18,john.donor@example.org,John SecretDonor,+919123456789,Private phone note\n",
        encoding="utf-8",
    )
    pg.locator("#tab-bar [role='tab']", has_text="Razorpay").click()
    pg.locator("#rp-csv-input").set_input_files(str(rp_csv))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)

    # Upload Flodesk Subscribers CSV with subscriber PII fields
    fd_csv = tmp_path / "synthetic_flodesk_pii.csv"
    fd_csv.write_text(
        "email,name,status,segments,created_at\n"
        "alice.sub@example.org,Alice SecretSub,active,Donors,2026-12-01\n"
        "bob.sub@example.org,Bob SecretSub,unsubscribed,Dispatch,2026-12-04\n",
        encoding="utf-8",
    )
    pg.locator("#tab-bar [role='tab']", has_text="Flodesk").click()
    pg.locator("#fd-sub-input").set_input_files(str(fd_csv))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)

    sensitive_tokens = [
        "jane.donor@example.org",
        "john.donor@example.org",
        "Jane SecretDonor",
        "John SecretDonor",
        "+919876543210",
        "+919123456789",
        "Home address note",
        "Private phone note",
        "alice.sub@example.org",
        "bob.sub@example.org",
        "Alice SecretSub",
        "Bob SecretSub",
    ]

    # Check Razorpay DOM, Flodesk DOM, Overall DOM, Printable Report DOM, and all localStorage
    for tab_label in ("Razorpay", "Flodesk", "Overall"):
        pg.locator("#tab-bar [role='tab']", has_text=tab_label).click()
        body_text = pg.locator("body").inner_text()
        for tok in sensitive_tokens:
            assert tok not in body_text, f"PII leaked in {tab_label} DOM: {tok}"

    pg.locator("#generate-report-btn").click()
    report_text = pg.locator("#report-document").inner_text()
    for tok in sensitive_tokens:
        assert tok not in report_text, f"PII leaked in printable report: {tok}"
    pg.locator("#close-report-btn").click()

    storage_dump = pg.evaluate("JSON.stringify(localStorage)")
    for tok in sensitive_tokens:
        assert tok not in storage_dump, f"PII leaked in localStorage: {tok}"

    # Confirm aggregate Unique Donors KPI is present without PII
    pg.locator("#tab-bar [role='tab']", has_text="Razorpay").click()
    assert "Unique Donors" in pg.locator("#tab-panels").inner_text()

    assert not local_failures
    assert not pg_errors
    assert not console_errors


def test_all_manual_upload_routes_valid_and_changed_columns(page, tmp_path):
    pg, pg_errors, console_errors, local_failures = page

    # 1. Razorpay: partial valid CSV (missing optional fee/tax) + changed-column rejection
    rp_partial = tmp_path / "rp_partial.csv"
    rp_partial.write_text(
        "id,created_at,amount,status\n"
        "pay_Part01,2026-12-10T09:00:00Z,3000,captured\n",
        encoding="utf-8",
    )
    pg.locator("#tab-bar [role='tab']", has_text="Razorpay").click()
    pg.locator("#rp-csv-input").set_input_files(str(rp_partial))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    rp_text = pg.locator("#tab-panels").inner_text()
    assert "Gross Donations" in rp_text
    assert "₹3,000" in rp_text
    assert "Net Settled Amount" not in rp_text  # safely omitted when fee/tax missing

    rp_changed = tmp_path / "rp_changed.csv"
    rp_changed.write_text("payment_total,note\n3000,test\n", encoding="utf-8")
    pg.locator("#rp-csv-input").set_input_files(str(rp_changed))
    pg.wait_for_selector(".schema-warn-card", timeout=5000)
    rp_warn = pg.locator(".schema-warn-card").inner_text()
    assert "Found headers: payment_total, note" in rp_warn
    assert "Expected one of: amount, status, method, created_at, fee, tax" in rp_warn
    assert "HANDOVER.md" in rp_warn

    # 2. Flodesk: valid campaigns CSV + changed-column rejection
    fd_valid = tmp_path / "fd_campaigns.csv"
    fd_valid.write_text(
        "name,sent_at,recipients,open_rate,click_rate\n"
        "Winter Appeal,2026-12-12,1000,48.5,9.2\n",
        encoding="utf-8",
    )
    pg.locator("#tab-bar [role='tab']", has_text="Flodesk").click()
    pg.locator("#fd-camp-input").set_input_files(str(fd_valid))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    assert "Flodesk Campaigns CSV · Manual" in pg.locator("#tab-panels").inner_text()

    fd_changed = tmp_path / "fd_changed.csv"
    fd_changed.write_text("campaign_title,opened_pct\nWinter,48.5\n", encoding="utf-8")
    pg.locator("#fd-camp-input").set_input_files(str(fd_changed))
    pg.wait_for_selector(".schema-warn-card", timeout=5000)
    fd_warn = pg.locator(".schema-warn-card").inner_text()
    assert "Found headers: campaign_title, opened_pct" in fd_warn
    assert "Expected one of: name, subject, recipients, open_rate, click_rate" in fd_warn

    # 3. Search Console: valid Queries CSV + changed-column rejection
    gsc_valid = tmp_path / "Queries.csv"
    gsc_valid.write_text(
        "Top queries,Clicks,Impressions,CTR,Position\n"
        "cws india,120,900,13.33%,1.5\n",
        encoding="utf-8",
    )
    pg.locator("#tab-bar [role='tab']", has_text="Search Console").click()
    pg.locator("#gsc-csv-input").set_input_files(str(gsc_valid))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    assert "Search Console CSV · Manual" in pg.locator("#tab-panels").inner_text()

    gsc_changed = tmp_path / "gsc_changed.csv"
    gsc_changed.write_text("search_term,visits\ncws,120\n", encoding="utf-8")
    pg.locator("#gsc-csv-input").set_input_files(str(gsc_changed))
    pg.wait_for_selector(".schema-warn-card", timeout=5000)
    gsc_warn = pg.locator(".schema-warn-card").inner_text()
    assert "Found headers: search_term, visits" in gsc_warn
    assert "Expected one of: top_queries, top_pages, date, device, country" in gsc_warn

    # 4. GA4: valid CSV with '#' metadata comments + changed-column rejection
    ga4_valid = tmp_path / "ga4_channels.csv"
    ga4_valid.write_text(
        "# ----------------------------------------\n"
        "# Traffic acquisition\n"
        "Session default channel group,Active users,Sessions,Engaged sessions,Engagement rate\n"
        "Organic Search,800,1000,650,65.0%\n",
        encoding="utf-8",
    )
    pg.locator("#tab-bar [role='tab']", has_text="Google Analytics").click()
    pg.locator("#ga4-csv-input").set_input_files(str(ga4_valid))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    assert "GA4 CSV · Manual" in pg.locator("#tab-panels").inner_text()

    ga4_changed = tmp_path / "ga4_changed.csv"
    ga4_changed.write_text("traffic_bucket,visitors\nSearch,800\n", encoding="utf-8")
    pg.locator("#ga4-csv-input").set_input_files(str(ga4_changed))
    pg.wait_for_selector(".schema-warn-card", timeout=5000)
    ga4_warn = pg.locator(".schema-warn-card").inner_text()
    assert "Found headers: traffic_bucket, visitors" in ga4_warn
    assert "Expected one of: sessions, active_users, total_users, views, engaged_sessions" in ga4_warn

    assert not local_failures
    assert not pg_errors
    assert not console_errors


def test_header_only_and_mixed_multifile_csv_validation(page, tmp_path):
    pg, pg_errors, console_errors, local_failures = page

    # 1. Header-only Razorpay CSV preserves found headers & explains 0 data rows
    rp_headers_only = tmp_path / "rp_empty_rows.csv"
    rp_headers_only.write_text("id,created_at,amount,status\n", encoding="utf-8")
    pg.locator("#tab-bar [role='tab']", has_text="Razorpay").click()
    pg.locator("#rp-csv-input").set_input_files(str(rp_headers_only))
    pg.wait_for_selector(".schema-warn-card", timeout=5000)
    warn_text = pg.locator(".schema-warn-card").inner_text()
    assert "0 data rows" in warn_text
    assert "Found headers: id, created_at, amount, status" in warn_text

    # Re-selecting the exact same filename after fixing on disk triggers change & clears warning
    rp_headers_only.write_text(
        "id,created_at,amount,status\npay_Reup1,2026-12-20T10:00:00Z,1500,captured\n",
        encoding="utf-8",
    )
    pg.locator("#rp-csv-input").set_input_files(str(rp_headers_only))
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    assert pg.locator(".schema-warn-card").count() == 0
    assert "₹1,500" in pg.locator("#tab-panels").inner_text()

    # 2. Mixed multi-file GSC upload (1 valid + 1 invalid) imports valid file AND keeps warning
    gsc_ok = tmp_path / "Queries.csv"
    gsc_ok.write_text(
        "Top queries,Clicks,Impressions,CTR,Position\ncws wildlife,90,600,15%,2.0\n",
        encoding="utf-8",
    )
    gsc_bad = tmp_path / "BadGsc.csv"
    gsc_bad.write_text("Top queries,RandomCol\ncws,foo\n", encoding="utf-8")
    pg.locator("#tab-bar [role='tab']", has_text="Search Console").click()
    pg.locator("#gsc-csv-input").set_input_files([str(gsc_ok), str(gsc_bad)])
    pg.wait_for_selector(".kpi-card .manual-badge", timeout=5000)
    assert pg.locator(".schema-warn-card").is_visible()
    assert "BadGsc.csv" in pg.locator(".schema-warn-card").inner_text()
    assert "Search Console CSV · Manual" in pg.locator("#tab-panels").inner_text()

    assert not local_failures
    assert not pg_errors
    assert not console_errors
