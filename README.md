# Centre for Wildlife Studies (CWS) — Communication Analytics Dashboard

A minimalist, wildlife-themed public communication dashboard for the **Centre for Wildlife Studies (CWS), Bengaluru**. It tracks outreach across all **8 platforms**: Website (SEO & Performance), Google Analytics (GA4), Google Search Console, Instagram, LinkedIn, YouTube, Flodesk, and Razorpay—combining automated daily public collection with privacy-safe manual CSV uploads.

> **Non-programmer handover guide:** See **[HANDOVER.md](HANDOVER.md)** for the ownership & export cadence table, why this replaces the monthly spreadsheet, column-rename recovery, and privacy rules.  
> **Selected measures & display map:** See **[DASHBOARD_MEASURES.md](DASHBOARD_MEASURES.md)** for the full list of chosen measures, chart/display types, target users, and decisions each view supports.

---

## Features
- **Automated Daily Collection:** Runs once daily at **06:00 IST** (`00:30 UTC`) via GitHub Actions and commits `docs/data.json` and `docs/history.json`.
- **Strict Availability Rule:** Missing or platform-blocked metrics are completely hidden (never shown as `"n/a"` or fake zeros). History-based growth metrics (`+numbers` / `+points` / `%`) appear automatically once ≥2 daily snapshots exist in `docs/history.json`.
- **Visual Post Tiles & Brand Logos:** Recognizable platform logos and thumbnail tile cards for recent posts across YouTube, Instagram, and LinkedIn (`linkedin.com/company/cwsindia`).
- **GA4, Search Console, Razorpay & Flodesk Manual CSV Tabs:** Dedicated browser-side CSV upload tabs where every manual number is tagged **`MANUAL`**, and all donor/subscriber PII (names, emails, phones) is stripped on upload and never stored or displayed.
- **Interactive Metric Definitions:** Every metric includes an **`i`** icon (hover, focus, or tap) explaining what it measures in plain language.
- **Static & Zero-Build:** Hosted directly from `/docs` on GitHub Pages with light/dark themes and responsive mobile layout.
- **One-Click Report Export:** Generates a clean A4 report with cover page, charts, and tables—exportable as **PDF** (`Print / Save PDF`), **HTML**, or **PNG**.

---

## One-Page Beginner Setup Guide

### Step 1: Create One Google API Key & Enable the 3 APIs
1. Open the [Google Cloud Console](https://console.cloud.google.com/) and sign in with your Google account.
2. Click the **Project dropdown** at the top left → **New Project** → name it `cws-analytics` → click **Create**, then select the new project.
3. Enable the 3 required free APIs (click **Enable** on each):
   - [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com)
   - [PageSpeed Insights API](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com)
   - [Places API (New)](https://console.cloud.google.com/apis/library/places.googleapis.com) *(Note: Google Cloud may ask you to link a billing account for Places API free-tier usage; Google gives a free monthly credit).*
4. Go to **APIs & Services → [Credentials](https://console.cloud.google.com/apis/credentials)**.
5. Click **+ Create Credentials → API key** and copy your key. *(You can use this single key for `YOUTUBE_API_KEY`, `PSI_API_KEY`, and `PLACES_API_KEY`, or create separate keys.)*

### Step 2: Find the Google Place ID for CWS Bengaluru
1. Open Google's official [Place ID Finder](https://developers.google.com/maps/documentation/javascript/examples/places-placeid-finder).
2. Type `Centre for Wildlife Studies, Bengaluru` in the search box and select the CWS Bengaluru location.
3. Copy the **Place ID** shown on the map popup (it starts with `ChIJ...`).

### Step 3: Create Your GitHub Repository & Upload This Project
1. Go to [GitHub](https://github.com/new), create a new repository (e.g. `cws-analytics-dashboard`), and push all files in this folder to the `main` branch.

### Step 4: Add Repository Secrets
1. In your GitHub repository, click **Settings** (top tab) → **Secrets and variables** (left sidebar) → **Actions**.
2. Click **New repository secret** for each of these:
   - `YOUTUBE_API_KEY` → your Google API key
   - `PSI_API_KEY` → your Google API key
   - `PLACES_API_KEY` → your Google API key
   - `PLACE_ID` → CWS Place ID (`ChIJ...`)
3. Also verify workflow write permissions: **Settings → Actions → General → Workflow permissions** → select **Read and write permissions** → **Save**.

### Step 5: Enable GitHub Pages
1. In your repository, go to **Settings → Pages** (left sidebar).
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Under **Branch**, select **`main`** and folder **`/docs`**, then click **Save**.
4. Wait ~1–2 minutes for GitHub Pages to publish your live dashboard URL (shown at the top of **Settings → Pages**).

### Step 6: Run Your First Collection Manually
1. Click the **Actions** tab in your repository.
2. Select **Daily CWS Analytics Collection** on the left.
3. Click **Run workflow → Run workflow**.
4. Once it finishes (~1–2 minutes), refresh your GitHub Pages URL to view your live dashboard. From now on, it updates automatically every morning at **06:00 IST**.

---

## Local Development & Testing

```bash
pip install -r requirements.txt
pytest -v
python collect.py
python -m http.server 8000 --directory docs
```

Then open `http://localhost:8000` in your browser. Set environment variables (`YOUTUBE_API_KEY`, `PSI_API_KEY`, `PLACES_API_KEY`, `PLACE_ID`) locally before running `python collect.py` to test authenticated sources.
