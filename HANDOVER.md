# CWS Communication Dashboard — Operations & Handover Guide

**Audience:** CWS Media, Outreach & Operations team (no programming background required).  
**Purpose:** Replace the manual 8-platform monthly reporting spreadsheet with one reliable dashboard that separates automated public collection from clearly labelled, privacy-safe manual CSV uploads.

---

## 1. Why This Replaces the Monthly Spreadsheet

| Problem with the Old Spreadsheet | How This Dashboard Solves It |
| --- | --- |
| **Manual copy-pasting from 8 tools** (prone to typos and stale cells) | Public sources (Website SEO, Instagram, LinkedIn, YouTube, Media Mentions) refresh automatically every morning at **06:00 IST**. |
| **Two people define "engagement rate" differently** | Every metric has an **`i`** icon with one agreed, written definition in plain English. |
| **Missing metrics turn into `0` or `"n/a"` and skew averages** | Missing or restricted metrics are completely hidden—never replaced with fake zeros. |
| **Raw donor emails/phones accidentally pasted into shared tabs** | **Privacy Guard** strips donor names, emails, phone numbers, and personal notes in your browser before any chart, table, or `localStorage` summary is created. |
| **No historical memory once a platform feed moves on** | Daily snapshots and monthly post archives are stored permanently in `docs/history.json`, so you can switch between **Recent Posts (10)** and **Monthly Analytics** anytime. |
| **Formatting slides/PDF every month takes hours** | Click **Generate Report** → **Print / Save PDF** for an A4-formatted report with charts and tables. |

---

## 2. All 8 Platforms — Who Refreshes What & How

| # | Platform | Refresh Mode | Who Refreshes | Cadence | How to Refresh / Export |
| --- | --- | --- | --- | --- | --- |
| 1 | **Website (cwsindia.org)** | **Automatic** (`collect.py`) | Automated (GitHub Actions) | Daily 06:00 IST | Runs automatically (`SEO` + `Performance` once `PSI_API_KEY` is added). Check **SEO** tab for the **Actionable Developer Fix List** & SSL alerts. |
| 2 | **YouTube** | **Automatic** (`collect.py`) | Automated (GitHub Actions) | Daily 06:00 IST | Uses public RSS fallback today; add `YOUTUBE_API_KEY` in GitHub Secrets for exact subscriber counts, comments, and Shorts detection. |
| 3 | **Instagram** | **Automatic** (`collect.py`) | Automated (GitHub Actions) | Daily 06:00 IST | Collects public follower counts, recent 10 posts, and all posts from the active calendar month without login. |
| 4 | **LinkedIn** | **Automatic** (`collect.py`) | Automated (GitHub Actions) | Daily 06:00 IST | Collects public company followers and recent posts, accumulating the full month across daily runs in `history.json`. |
| 5 | **Google Analytics (GA4)** | **Manual CSV Upload** (`Manual` badge) | Web / Comms Coordinator | Monthly (1st–3rd of month) | In GA4: **Reports → Acquisition → Traffic acquisition** (or **Engagement → Pages and screens**) → top-right **Share / Export → Download CSV** → upload on **Google Analytics** tab. |
| 6 | **Google Search Console** | **Manual CSV Upload** (`Manual` badge) | Web / Comms Coordinator | Monthly (1st–3rd of month) | In Search Console: **Performance → Search results** (set date range to last month) → **Export → Download CSV** → unzip and drop `Queries.csv`, `Pages.csv`, `Dates.csv`, `Devices.csv`, `Countries.csv` on **Search Console** tab. |
| 7 | **Flodesk** | **Manual CSV Upload** (`Manual` badge) | Newsletter Lead | Monthly (1st–3rd of month) | In Flodesk: export **Emails / Campaign analytics CSV** and/or **Audience → Subscribers CSV** → upload on **Flodesk** tab. *(Subscriber emails are never stored or displayed.)* |
| 8 | **Razorpay** | **Manual CSV Upload** (`Manual` badge) | Finance / Fundraising Lead | Monthly (1st–3rd of month) | In Razorpay Dashboard: **Transactions → Payments → Export CSV** (select date range) → upload on **Razorpay** tab. *(Donor names/emails/phones are stripped immediately.)* |

*(Bonus automated source: **Press & Media Mentions** refreshes daily from public Google News RSS.)*

> **Rule for Manual Numbers:** Every metric, chart, and table coming from Google Analytics, Search Console, Razorpay, or Flodesk is permanently tagged with an orange **`MANUAL`** badge (and labelled **Manual Upload** in PDF/HTML reports) so leadership always knows what was uploaded vs. auto-refreshed.

---

## 3. Shared Metric Definitions (So Everyone Agrees)

- **Combined Followers (Not Unique Audience):** Sum of followers/subscribers across YouTube, Instagram, and LinkedIn. Because one person may follow CWS on multiple channels, this is reach across channels, not unique individuals.
- **Public Engagement Rate:** `(Average Interactions per Post ÷ Followers) × 100`, where Interactions = Likes + Comments (+ Shares if exposed).
- **Monthly Analytics vs. Recent Posts (10):**
  - **Recent Posts (10)** shows the latest 10 posts for quick pulse checks.
  - **Monthly Analytics** aggregates all posts published during a calendar month (IST) and archives completed months in `docs/history.json`.
- **Google Analytics Engagement Rate:** Percentage of GA4 sessions lasting >10 seconds, triggering a key event, or viewing 2+ pages.
- **Search Console Avg Position:** Impression-weighted average ranking in Google Search (lower is closer to #1).
- **Razorpay Net Settled Amount:** Gross successful payments minus Razorpay gateway fees and GST.

---

## 4. What Happens When a Platform Renames a Column? (Schema Drift)

Platforms occasionally rename CSV export columns (for example, `Active users` → `Total users`, or `Amount` → `Payment Amount`). The dashboard is built so it **never crashes or silently shows fake zeros**:

1. **Automatic Alias Matching:** For every metric, `docs/app.js` checks a list of known header variations (`pickCol(row, ["amount", "amount_inr", "payment_amount", "total_amount"])`). Common renames work automatically.
2. **Safe Omission:** If one optional column is renamed (say `Tax`), only that card is hidden while all other cards (`Gross Donations`, `Success Rate`, etc.) still render normally.
3. **Clear Warning Banner:** If all expected columns in an uploaded file fail to match, an orange **Column Mismatch / Schema Change Detected** banner appears telling you:
   - **Found headers:** the exact column names inside your CSV
   - **Expected one of:** the column names the dashboard looks for
4. **How to Fix a Renamed Column in 2 Minutes:**
   - Open `docs/app.js` on GitHub (click the pencil **Edit** icon).
   - Search (`Ctrl+F`) for the expected column name shown in the banner (for example `"active_users"` or `"amount_inr"`).
   - Add the new lowercase underscore-separated header name from `"Found headers"` inside that `[...]` list, then click **Commit changes**.

---

## 5. Privacy & Security Rules (Non-Negotiable)

- **Zero Donor PII Stored or Charted:** Razorpay donor names, emails, phone numbers, and personal notes—and Flodesk subscriber emails/names—are stripped in memory on upload. Unique donors are counted in memory for a single integer KPI and discarded. Nothing containing PII enters `localStorage`, any table, any chart, or any exported report.
- **Zero Passwords or API Keys in Code:** Public API keys (`YOUTUBE_API_KEY`, `PSI_API_KEY`, `PLACES_API_KEY`, `PLACE_ID`) live exclusively in GitHub **Settings → Secrets and variables → Actions**.

---

## 6. Monthly Non-Programmer Routine (10 Minutes)

1. Open the dashboard URL (GitHub Pages) on the 1st–3rd of the month.
2. Check **Overall → Monthly Analytics** and select the completed month.
3. Export CSVs from **Google Analytics**, **Search Console**, **Flodesk**, and **Razorpay** and drop them into their matching tabs.
4. Click **Generate Report** → **Print / Save PDF** to distribute the monthly report.
5. Check the **SEO** tab's **Actionable Developer Fix List** (click **Copy Fix Checklist** and send to your web developer if any broken links or SSL expiry alerts appear).

### Quick Troubleshooting
- **A social platform tab disappeared or says `Cached`:** Platforms occasionally rate-limit public requests. The dashboard automatically keeps the last successful snapshot (`Cached` pill) and retries next morning at 06:00 IST. To retry sooner, open GitHub → **Actions → Daily CWS Analytics Collection → Run workflow**.
- **Razorpay amounts look 100× too big:** Razorpay API exports sometimes use paise instead of rupees. Click **Mode: Rupees (₹)** on the Razorpay tab to toggle to **Mode: Paise (÷100)**.
