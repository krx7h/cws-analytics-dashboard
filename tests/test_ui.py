"""Automated browser UI regression tests for the CWS Communication Dashboard."""

from __future__ import annotations

import functools
import http.server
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

    # Verify KPI cards exist and have source + Auto badges + Refreshed timestamps
    cards = pg.locator(".kpi-card")
    assert cards.count() >= 6
    text_all = pg.locator("#tab-panels").inner_text()
    for expected in ("97,011", "170", "1,963", "3,587", "65.4", "0.28%"):
        assert expected in text_all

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
