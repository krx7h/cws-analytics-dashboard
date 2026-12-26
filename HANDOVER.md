# CWS Communication Dashboard — Operations & Handover Guide

**Audience:** CWS Communications, Fundraising/Finance, and Operations teammates (no programming background required).  
**Purpose:** Operate, verify, and troubleshoot both dashboard routes—**Automated Daily Refresh** and **Manual CSV Uploads**—safely, without spreadsheets, fake zeros, leaked credentials, or exposed donor data.

> **Quick-Find Index:**  
> **Find an owner / cadence:** [Section 2](#2-ownership--check-schedule-all-sources) · **Try both routes in 5 mins:** [Section 3](#3-teammate-trial-guide-test-both-routes-in-5-minutes) · **Fix renamed CSV columns:** [Section 4](#4-what-to-do-when-platform-csv-columns-change) · **Report failures safely:** [Section 5](#5-how-to-report-failures-safely) · **Credential rules:** [Section 6](#6-how-to-store-and-use-credentials-safely-zero-sharing-rule)

---

## 1. Quick Map: How the Dashboard Works

| Label You See on a Card | Route Type | How Data Arrives | Can You Edit It in Browser? |
| --- | --- | --- | --- |
| `<Source> · Auto` | **Automated Refresh** (`collect.py`) | Collected daily at **06:00 IST** (`00:30 UTC`) from public feeds & approved APIs into `docs/data.json` | No — updated automatically |
| `<Source> · Manual` | **Manual CSV Upload** (`docs/app.js`) | Exported by a CWS teammate from the platform and dropped into the browser (never auto-refreshed) | Yes — upload a newer CSV or click Clear |
| `<Source> · Sample` | **Sample Preview Mode** | Clearly labelled built-in demonstration data for testing layout and walkthroughs before real exports are ready | Yes — click **Clear** or upload a real CSV to replace it |
| `Cached` / Omitted card | **Safe Fallback** | When a live source hits a quota/network limit, the dashboard keeps the last good snapshot (`Cached`) or hides missing numbers rather than showing a fake `0` | Retry next run or check troubleshooting (§5) |

---

## 2. Ownership & Check Schedule (All Sources)

Every feed and upload has a named CWS owner role and a regular check cadence so nothing silently goes stale.

| Source / Tab | Route | Primary Owner (Role) | Backup / Escalation | How Often to Check or Upload | What to Check / Export |
| --- | --- | --- | --- | --- | --- |
| **Website SEO & Performance** (`cwsindia.org`) | **Auto** | Communications Coordinator | Technical Maintainer | **Weekly** (Monday 10:00 IST) | Check **SEO** & **Performance** tabs for critical HTTP/SSL alerts and Mobile Lighthouse scores (`PSI_API_KEY` required). |
| **YouTube** | **Auto** | Communications Coordinator | Technical Maintainer | **Weekly** (Monday 10:00 IST) | Verify `Last refreshed` timestamp; confirm subscriber/video metrics (`YOUTUBE_API_KEY` gives full comments/views/Shorts). |
| **Instagram & LinkedIn** | **Auto** | Social Media / Comms Lead | Technical Maintainer | **Weekly** & **Monthly (1st–3rd)** | Switch to **Monthly Analytics** on the **Overall** tab on the 1st–3rd to confirm full-month posts accumulated cleanly. |
| **Media Mentions** (Google News RSS) | **Auto** | Communications Coordinator | Technical Maintainer | **Weekly** (Monday 10:00 IST) | Scan **Media Mentions** for recent press articles and alert items. |
| **Google Reviews** (`PLACES_API_KEY`) | **Auto** *(Pending creds)* | Technical Maintainer | Operations Lead | **Monthly check** until enabled | Currently omitted (`unavailable`) until valid `PLACES_API_KEY` + `PLACE_ID` secrets are approved and added. |
| **Google Analytics (GA4)** | **Manual CSV** | Web / Comms Coordinator | Operations Lead | **Monthly (1st–3rd)** | GA4 → **Reports** (*Traffic acquisition*, *Pages & screens*, *Daily overview*) → **Share / Export → Download CSV** → upload on **Google Analytics** tab. |
| **Google Search Console** | **Manual CSV** | Web / Comms Coordinator | Operations Lead | **Monthly (1st–3rd)** | Search Console → **Performance → Search results** (previous month) → **Export → Download CSV** → unzip and drop CSVs on **Search Console** tab. |
| **Flodesk** (Campaigns & Subscribers) | **Manual CSV** | Newsletter / Comms Lead | Comms Coordinator | **Monthly (1st–3rd)** or post-campaign | Flodesk → export **Campaign analytics CSV** and/or **Audience → Subscribers CSV** → upload on **Flodesk** tab *(emails are stripped automatically)*. |
| **Razorpay** (Donations) | **Manual CSV** | Finance / Fundraising Lead | Operations Lead | **Monthly (1st–3rd)** & post-campaign | Razorpay → **Transactions → Payments → Export CSV** → upload on **Razorpay** tab *(donor names, emails, phones stripped automatically)*. |

---

## 3. Teammate Trial Guide: Test Both Routes in 5 Minutes

Use this walkthrough to test or simulate both routes without breaking live data:

### Route A — Simulate & Test Manual CSV Upload (Browser)
1. **Open the dashboard** (`http://localhost:8000/` locally or your GitHub Pages URL).
2. **Simulate cleanly with Sample data:** On **Overall**, click **Load All Missing Samples** → switch to **Razorpay**, verify every card shows **`Razorpay CSV · Sample`**, an orange preview banner is visible, and the table shows 5 sample rows.
3. **Test a valid CSV upload:** Upload a CSV with columns like `id,created_at,amount,status` (or real Razorpay export) on the **Razorpay** tab → verify badges switch from **`Sample`** to **`Razorpay CSV · Manual`** with **`Last uploaded`** timestamp.
4. **Test Column-Change / Empty-Row protection:** Upload a CSV whose columns were renamed (for example `payment_total,note`) or an empty header-only CSV → verify the orange **`Column Mismatch / Schema Change Detected`** banner appears showing **`Found headers:`** and **`Expected one of:`** while **preserving previously loaded cards**.
5. **Test Privacy Guard:** Confirm donor names, email addresses, and phone numbers never appear in any KPI card, table, chart, or the **Generate Report** view.
6. **Clean up test data:** Click **Clear Uploaded CSV** (for uploaded files) or **Clear Sample Data** on the tab—or click **Clear Sample Previews** on **Overall**—when done.

### Route B — Run or Simulate Automated Refresh (CLI / GitHub Actions)
1. **Simulate safely without live keys (dry/offline test):** From the repository root in Terminal, run `.venv/bin/python -m pytest -v tests` (expected: `21 passed`) or `.venv/bin/python collect.py` without credentials → verify mocked tests pass or missing-secret sources (`google_reviews`) log a clean skip without crashing or printing any secret.
2. **Run a live automated refresh (with approved credentials):**
   - **Option 1 (GitHub Actions — team standard):** Open the GitHub repository → **Actions → Daily CWS Analytics Collection → Run workflow**.
   - **Option 2 (Local authorized shell):** Export `YOUTUBE_API_KEY` and `PSI_API_KEY` in memory (never inside files) and run `.venv/bin/python collect.py`.
3. **Verify the result:** Check `docs/data.json` (`last_refreshed` timestamp and `collection_status`) and reload the dashboard **Overall** tab to confirm refreshed numbers and `Auto` timestamps.

---

## 4. What to Do When Platform CSV Columns Change

Platforms occasionally rename export columns (e.g., `Amount` → `Payment Total`, or `Active users` → `Visitors`) or export an empty date range (`0` rows). The dashboard is built to **keep prior valid numbers intact** and tell you exactly what went wrong.

### Step 1: Read the Orange Alert Banner
When an upload cannot be read, an orange box appears above the drop zone:
> **`Column Mismatch / Schema Change Detected (<filename>):`**  
> - **Why it stopped:** Either `No expected ... columns matched`, `File contains headers only and 0 data rows`, or `No readable CSV header row found`.  
> - **`Found headers:`** Exact column names from row 1 of your file (lowercase with underscores, e.g., `payment_total, note`).  
> - **`Expected one of:`** Column names the dashboard currently recognizes.

### Step 2: Choose Fix Option A or Option B
- **Option A (Fastest — Re-export Standard Report, 1 minute):**  
  Go back to Razorpay, Flodesk, Search Console, or GA4 and check you exported the **standard report** (e.g., Razorpay *Payments* instead of *Settlements*, GA4 *Traffic acquisition* or *Pages and screens*, and ensure at least 1 data row exists in the selected date range). Re-upload the new CSV; **re-selecting the same filename is supported**.
- **Option B (Permanent Code Alias — 2 minutes, no re-exporting needed):**  
  1. Open `docs/app.js` in GitHub (click the **Edit** pencil icon) or in your editor.
  2. Press `Ctrl+F` / `Cmd+F` to search for the expected column name shown in the banner (for example `"amount_inr"` for Razorpay, `"open_rate"` for Flodesk, `"active_users"` for GA4, or `"top_queries"` for Search Console).
  3. Add the exact header from **`Found headers:`** into that `[...]` alias list (keeping quotes and comma), e.g.:  
     `pickCol(r, ["amount", "amount_inr", "payment_amount", "payment_total"])`
  4. Commit the change on a branch/PR and refresh the dashboard page.
  5. *(If you are not comfortable editing `docs/app.js`, copy the orange banner text and send it to the Technical Maintainer — see §5.)*

> **Razorpay Rupee vs. Paise Tip:** If donation amounts appear **100× too large** (for example `₹2,50,000` instead of `₹2,500`), the export stored amounts in paise. Click **Mode: Rupees (₹)** once on the **Razorpay** tab to switch to **Mode: Paise (÷100)**.

---

## 5. How to Report Failures Safely

Use this decision table when something looks wrong:

| Symptom Observed | What Happened | Safe Immediate Action | Escalate To & What to Attach |
| --- | --- | --- | --- |
| **Orange `Column Mismatch` banner** on Manual tab | Renamed header, wrong CSV report type, or 0-row export | Try Option A (§4) re-export; check your selected date range has rows. | **Technical Maintainer** — share a screenshot of the **orange banner only** (`Found headers:` + filename). **Never attach the raw donor CSV.** |
| **A social card shows `Cached` or is missing** | Platform rate-limited public scraping or transient network error | Prior valid snapshot is safely preserved; re-check next day at **06:00 IST** or trigger **Actions → Run workflow**. | **Technical Maintainer** (if missing 2+ days running) — send the **GitHub Actions Run URL** and source name. |
| **Critical SSL or HTTP alert** on SEO tab / CI | Website HTTPS cert expiring/invalid or `cwsindia.org` returned HTTP error | On SEO tab, click **Copy Fix Checklist**. | **CWS Web Developer + Operations Lead** — send the copied checklist and SEO alert message. |
| **Red ❌ in GitHub Actions (`Daily CWS Analytics Collection`)** | Collector crash, missing/expired API secret, or repo permission issue | Do **not** edit `docs/data.json` manually; check **Actions** run log summary. | **Technical Maintainer** — share only the **GitHub Actions Run URL**. |
| **Dashboard numbers disagree with platform** | Comparing **Recent Posts (10)** vs. **Monthly Analytics**, or **Sample** data is still loaded | Check the card badge (`Auto` vs `Manual` vs `Sample`) and click **`i`** for the exact formula. | **Comms Coordinator** — include metric name, badge label, and date shown on card. |

**Mandatory Privacy Rule When Reporting Failures:** Never paste raw donor/subscriber emails, phone numbers, names, or live API keys into screenshots, Slack/Teams messages, emails, or GitHub issues.

---

## 6. How to Store and Use Credentials Safely (Zero Sharing Rule)

The automated refresh uses optional/required service keys (`YOUTUBE_API_KEY`, `PSI_API_KEY`, `PLACES_API_KEY`, `PLACE_ID`, and optional `SLACK_WEBHOOK_URL`). **Teammates never pass API keys in chat, email, spreadsheets, or code.**

1. **Where Authorized Credentials Live:**  
   Store all keys exclusively in GitHub **Repository Settings → Secrets and variables → Actions**. Once saved, GitHub encrypts them, injects them into `daily.yml` at runtime, and masks them in workflow logs (`***`).
2. **Where Credentials Must NEVER Appear:**  
   - Never hardcode keys into `collect.py`, `.github/workflows/daily.yml`, `docs/app.js`, or `docs/data.json`.
   - Never commit `.env` files, key `.txt` files, or API test URLs containing `?key=...` to Git.
   - Never paste keys into ProjeX reports, PDFs, Slack messages, or support screenshots.
3. **Local Testing Without Leaving Secrets Behind:**  
   If the Technical Maintainer needs to run `collect.py` from a laptop, read keys into the active terminal session only (using `export` in memory or a temporary prompt without saving to tracked files), or run without keys for public/mocked verification.
4. **Built-in Log & Privacy Protection:**  
   - `RedactKeys` in `collect.py` automatically masks URL `?key=` parameters (`key=REDACTED`) and raw Google key strings (`AIzaREDACTED`) if an HTTP error is logged.
   - In the browser, Razorpay/Flodesk uploads strip donor/subscriber PII before anything renders or saves to `localStorage`.
5. **If a Key Is Ever Exposed Accidentally:**  
   Immediately **revoke/delete the old key** in Google Cloud Console, generate a replacement, and update the secret in GitHub **Settings → Secrets and variables → Actions** — do not just edit a message or commit over it.

---

## 7. Quick Monthly Handover Routine (10 Minutes)

1. **1st–3rd of the month:** Check **Overall → Monthly Analytics** for automated platform totals (`Auto`).
2. **Export & Upload Manuals:** Upload **GA4**, **Search Console**, **Flodesk**, and **Razorpay** CSVs (`Manual`). Check for any orange banners (§4).
3. **Generate Leadership Pack:** Click **Generate Report → Print / Save PDF** to save the monthly A4 communication report.
4. **Review Health:** Open the **SEO** tab and share any red/amber alerts with the Web Developer using **Copy Fix Checklist**.

---

## 8. Handover Guide Trial & Revision Log

- **Trial Participant (Non-Author):** Project User (`krx7h`, who did not write `HANDOVER.md`) on **26 December 2026 (21:42 IST)** against the running dashboard (`http://localhost:8000/`).
- **Trial Outcome & Blockers:** Reviewer confirmed `"tested"` across ownership lookup, Route A (Manual CSV / Sample), Route B (Automated Refresh), column-change steps, failure reporting, and credential safety, with **no reported blockers**. *(External CWS NGO staff sign-off with institutional production exports remains pending live handover.)*
- **Revisions Applied After Trial & Code Cross-Check:**
  1. Added the **Quick-Find Index** below the Purpose line so first-time readers jump straight to Owners, Both Routes, Column Fixes, Failure Reporting, or Credential Rules.
  2. Aligned button labels in Section 3 with `docs/app.js` (`Clear Sample Previews`, `Clear Sample Data`, `Clear Uploaded CSV`, `Load Sample Data`) so wording never misleads users.
  3. Clarified repository-root Terminal context and expected `21 passed` verification output in Section 3 (Route B).
  4. Added Section 8 (this log) documenting trial evidence and revisions inside both `HANDOVER.md` and the consolidated PDF report.
