# CWS Communication Analytics Dashboard — Selected Measures, Display Map & Audience

This document records the key measures selected for the **Centre for Wildlife Studies (CWS), Bengaluru** Communication Analytics Dashboard, matching the agreed definitions in [HANDOVER.md](HANDOVER.md) and `METRIC_DEFINITIONS` in [docs/app.js](docs/app.js), along with each measure's source, refresh mode, chosen chart/display, primary user, and decision purpose.

---

## 1. Primary Users & Decisions Supported

| User Role | Primary Tabs Used | Key Questions Answered |
| --- | --- | --- |
| **CWS Leadership / Management** | **Overall**, **Generate Report** | Is overall public outreach growing across channels? Which platforms deliver the strongest engagement? How are donations and newsletter reach trending this month? |
| **Media & Outreach Team** | **YouTube**, **Instagram**, **LinkedIn**, **Media Mentions**, **Google Reviews** | Which conservation topics and post formats (video, short, reel, image) engage audiences best? How often are we publishing, and which news outlets are covering CWS? |
| **Web & Comms Coordinator** | **SEO**, **Performance**, **Google Analytics (GA4)**, **Google Search Console** | Is `cwsindia.org` fast, healthy, and mobile-friendly? Are SSL certificates valid or links broken? Which search queries and pages bring visitors and conversions? |
| **Newsletter Lead** | **Flodesk** | Are email open and click-to-open rates improving across campaigns? How is the active subscriber base growing across segments? |
| **Finance / Fundraising Lead** | **Razorpay** | What are gross and net settled donations, payment success rates, and preferred payment methods (without exposing donor PII)? |

---

## 2. Source Map & Refresh Cadence

| Source / Platform | Tab | Refresh Type | Automated / Owner |
| --- | --- | --- | --- |
| **YouTube (`@cwsindia`)** | YouTube, Overall | **Auto** (Daily 06:00 IST) | `collect.py` via YouTube Data API v3 (public RSS fallback if unconfigured) |
| **Instagram (`@cwsindia`)** | Instagram, Overall | **Auto** (Daily 06:00 IST) | `collect.py` via public profile collection (no login) |
| **LinkedIn (`cwsindia`)** | LinkedIn, Overall | **Auto** (Daily 06:00 IST) | `collect.py` via public company page collection |
| **Website SEO (`cwsindia.org`)** | SEO, Overall | **Auto** (Daily 06:00 IST) | `collect.py` homepage + SSL + polite sitemap crawl |
| **Website Performance** | Performance, SEO | **Auto** (Daily 06:00 IST) | `collect.py` via Google PageSpeed Insights API v5 (Mobile & Desktop) |
| **Press & Media Mentions** | Media Mentions | **Auto** (Daily 06:00 IST) | `collect.py` via Google News RSS |
| **Google Reviews** | Google Reviews, Overall | **Auto** (Daily 06:00 IST) | `collect.py` via Google Places API (New) *(omitted until `PLACES_API_KEY` + `PLACE_ID` are set)* |
| **Google Analytics (GA4)** | Google Analytics | **Manual** (Monthly CSV) | Web / Comms Coordinator (`localStorage` in-browser) |
| **Google Search Console** | Search Console | **Manual** (Monthly CSV) | Web / Comms Coordinator (`localStorage` in-browser) |
| **Flodesk** | Flodesk | **Manual** (Monthly CSV) | Newsletter Lead (`localStorage` in-browser; emails stripped) |
| **Razorpay** | Razorpay | **Manual** (Monthly CSV) | Finance / Fundraising Lead (`localStorage` in-browser; donor PII stripped) |

---

## 3. Selected Measures, Displays & Intended Use

### A. Overall Cross-Platform Summary (**Overall** Tab)

| Selected Measure | Agreed Definition | Source & Mode | Chart / Display | Who Uses It | What It Helps Them Understand |
| --- | --- | --- | --- | --- | --- |
| **Combined Followers** | Sum of public followers/subscribers across available social platforms (labelled *Not unique audience*) | Social Platforms · **Auto** | **KPI Card** | Leadership, Outreach | Total channel reach across YouTube, Instagram, and LinkedIn without implying deduplicated people |
| **Total Published Posts** | Cumulative public posts/videos where platform lifetime totals are exposed | Social Platforms · **Auto** | **KPI Card** | Outreach | Overall volume of public content produced |
| **Recent / Monthly Interactions** | Combined likes/reactions, comments, and available shares across the last 10 posts/platform or active calendar month | Social Platforms · **Auto** | **KPI Card** | Leadership, Outreach | Total active audience response across channels |
| **Recent / Monthly Video Views** | Sum of public video views where view counts are exposed | Social Platforms · **Auto** | **KPI Card** | Outreach | Reach of video storytelling |
| **Avg Interactions / Post & Avg Engagement Rate** | Mean interactions per post and `(Avg Interactions ÷ Followers) × 100` | Social Platforms · **Auto** | **KPI Cards** | Leadership, Outreach | Quality of audience engagement normalized for account size |
| **Audience Share by Platform** | Proportion of combined public followers held by each social channel | Social Platforms · **Auto** | **Doughnut Chart** | Leadership | Where CWS's audience is concentrated across channels |
| **Platform Engagement Comparison** | Engagement rate (%) or avg interactions/post across platforms | Social Platforms · **Auto** | **Bar Chart** + **Breakdown Table** | Leadership, Outreach | Which platforms generate higher engagement per post relative to follower count |
| **Month-over-Month Interactions** | Monthly total interactions across archived months in `history.json` (≥2 months) | Social Platforms · **Auto** | **Bar Chart** | Leadership | Whether monthly outreach engagement is rising or dipping over time |
| **Website & SSL Health Alerts** | Critical/warning alerts for SSL validity/expiry, broken links, missing `<h1>`, low alt text, or low mobile score | Website SEO / PSI · **Auto** | **Alert Banner List** | Web Coordinator | Urgent site issues that hurt trust, accessibility, or search visibility |
| **Connected Platform Snapshot** | Headline KPIs from SEO, Performance, Media Mentions, Google Reviews, and manual/sample CSV imports | All Sources · **Auto / Manual / Sample** | **Connected Status Grid** | Leadership, All Leads | Single-screen health check of every connected and pending source |

---

### B. Social Channels (**YouTube**, **Instagram**, **LinkedIn** Tabs)

| Selected Measure | Agreed Definition | Source & Mode | Chart / Display | Who Uses It | What It Helps Them Understand |
| --- | --- | --- | --- | --- | --- |
| **Followers / Subscribers (+ Growth)** | Public followers/subscribers and net/% change vs prior daily snapshot (≥2 snapshots) | YouTube API/RSS, Instagram, LinkedIn · **Auto** | **KPI Card** + **Line Chart (Follower Trend)** | Outreach, Leadership | Daily audience growth trajectory and retention per channel |
| **Public Engagement Rate & Posting Frequency** | `(Avg Interactions ÷ Followers) × 100` and estimated posts/week | Social Channels · **Auto** | **KPI Cards** | Outreach | Whether publishing cadence is consistent and translating into engagement |
| **Total & Average Likes, Comments, Shares, Views** | Sum and per-post mean over Last 10 posts or Monthly Archive | Social Channels · **Auto** | **KPI Cards** | Outreach | Granular reaction breakdown (e.g., conversation depth via comments vs passive views) |
| **Interactions per Recent Post** | Public interactions (or views) for each of the most recent collected posts | Social Channels · **Auto** | **Bar Chart** | Outreach | Spotting breakout posts or sudden drops in recent publishing |
| **Content Type Mix** | Breakdown by format (`video`, `short`, `reel`, `image`, `text`) | Social Channels · **Auto** | **Doughnut Chart** | Outreach | Balance of formats published across the channel |
| **Avg Interactions by Conservation Topic** | Posts grouped by conservation theme/keyword (e.g., *Wild Shaale*, *Tigers & Large Mammals*) | Social Channels · **Auto** | **Bar Chart** | Outreach, Program Teams | Which conservation themes resonate strongest with the public |
| **Best & Lowest-Performing Posts + Recent Post Gallery** | Highest/lowest interaction posts and visual post cards with topic tags and timestamps | Social Channels · **Auto** | **Highlight Cards** + **Post Tile Grid** | Outreach | Concrete examples of what creative/copy worked or underperformed |

---

### C. Website Health, Search & Reputation (**SEO**, **Performance**, **Media Mentions**, **Google Reviews** Tabs)

| Selected Measure | Agreed Definition | Source & Mode | Chart / Display | Who Uses It | What It Helps Them Understand |
| --- | --- | --- | --- | --- | --- |
| **Lighthouse SEO, Mobile & Desktop Performance, Accessibility, Best Practices** | Automated Google Lighthouse scores (0–100) for `cwsindia.org` | PageSpeed Insights · **Auto** | **SVG Radial Gauges** | Web Coordinator, Leadership | High-level website quality and mobile vs desktop speed readiness |
| **Core Web Vitals & Diagnostics** | `Page Load`, `FCP`, `LCP`, `CLS`, `INP` (when field data exists), `TBT`, `TTFB`, `Speed Index`, Page Size, Requests, Unused JS/CSS, Compression, Caching | PageSpeed Insights · **Auto** | **KPI Cards** + **Doughnut Chart (Resource Breakdown)** | Web Coordinator / Developer | Exact technical bottlenecks slowing down donors and visitors |
| **Sitemap URLs, Crawlable Pages, Links, Image Alt Coverage & SEO Checks** | Site crawlability, SSL validity/expiry, metadata, `<h1>`, broken links/images, Schema.org, Open Graph | Website SEO Crawl · **Auto** | **KPI Cards**, **Health Checks Table**, **Developer Fix Checklist** | Web Coordinator / Developer | Actionable, copy-ready checklist of SEO and accessibility fixes |
| **Media Mentions, Monthly Count & Top Publications** | Public news articles mentioning CWS and distinct outlets | Google News RSS · **Auto** | **KPI Cards**, **Bar Chart (Top Publications)**, **Articles Table** | Media / PR Lead, Leadership | Earned press reach and which publications cover CWS |
| **Google Rating & Total Reviews (+ Growth/Trend)** | Public Google Maps star rating (out of 5.0) and review count | Google Places · **Auto** *(when configured)* | **KPI Cards** + **Dual-Axis Line Chart** | Outreach, Leadership | Public perception and review momentum on Google Maps |

---

### D. Private / Manual CSV Sources (**Google Analytics**, **Search Console**, **Flodesk**, **Razorpay** Tabs)

| Selected Measure | Agreed Definition | Source & Mode | Chart / Display | Who Uses It | What It Helps Them Understand |
| --- | --- | --- | --- | --- | --- |
| **GA4 Users, Sessions, Engaged Sessions, Engagement Rate, Pageviews, Conversions** | Website traffic and goal completions from GA4 exports | GA4 CSV · **Manual** *(or Sample)* | **KPI Cards** | Web Coordinator, Leadership | Real visitor volume, engagement quality, and key conversion actions |
| **GA4 Acquisition Channels, Traffic Trend & Top Pages** | Sessions by default channel group, daily sessions, and top pages | GA4 CSV · **Manual** *(or Sample)* | **Doughnut Chart**, **Line Chart**, **Top Pages Table** | Web Coordinator, Outreach | Which channels (Search, Social, Direct) drive traffic and which pages attract views |
| **GSC Search Clicks, Impressions, CTR, Avg Position** | Organic Google Search performance and impression-weighted average rank | Search Console CSV · **Manual** *(or Sample)* | **KPI Cards** | Web Coordinator | How discoverable CWS is on Google Search and how often searchers click |
| **GSC Daily Trend, Top Queries, Devices & Landing Pages** | Daily clicks/impressions, top keywords, device split, and top URLs/countries | Search Console CSV · **Manual** *(or Sample)* | **Dual-Axis Line Chart**, **Bar Chart**, **Doughnut Chart**, **Dimension Tables** | Web Coordinator, Outreach | What people search to find CWS and whether mobile search experience needs focus |
| **Flodesk Campaigns, Emails Sent, Open Rate, Click Rate, CTOR, Unsubscribe Rate** | Email newsletter campaign reach and engagement | Flodesk Campaigns CSV · **Manual** *(or Sample)* | **KPI Cards**, **Grouped Bar Chart**, **Campaigns Table** | Newsletter Lead, Outreach | Which newsletter subjects/issues drive opens and link clicks |
| **Flodesk Total/Active/Inactive Subscribers, Segments & Sign-up Trend** | Audience list health and segment mix (emails stripped on upload) | Flodesk Subscribers CSV · **Manual** *(or Sample)* | **KPI Cards**, **Doughnut Chart**, **Line Chart** | Newsletter Lead | List health, segment distribution, and monthly subscriber growth |
| **Razorpay Gross Donations, Net Settled Amount, Payments, Avg Donation, Success Rate, Fees/Tax, Unique Donors** | Successful payment totals, net after gateway fees/GST, failure count, and in-memory unique donor count (all PII stripped) | Razorpay CSV · **Manual** *(or Sample)* | **KPI Cards** | Finance / Fundraising Lead, Leadership | Net fundraising revenue, payment friction (failed/refunded), and donor count privately |
| **Razorpay Donations Over Time, Payment Method Mix & Payments Summary** | Daily donation totals, UPI/Card/Netbanking split, and PII-free transaction rows | Razorpay CSV · **Manual** *(or Sample)* | **Bar Chart**, **Doughnut Chart**, **Sanitized Summary Table** | Finance / Fundraising Lead | Fundraising campaign spikes and which payment methods donors prefer |

---

## 4. Reporting & Guardrails Built Into Every Display

- **Strict Hide-if-Unavailable Rule:** Missing or unconfigured metrics (e.g., `INP` without Chrome UX field data, or `Google Reviews` without `PLACES_API_KEY`) are completely omitted—never shown as `0` or `"n/a"`.
- **Transparent Provenance:** Every displayed card, gauge, chart, and table carries its source and mode badge (`Auto`, `Manual`, or `Sample`) plus its last refresh/upload timestamp.
- **Privacy Guard:** All donor and subscriber PII (names, emails, phones, personal notes) is stripped in-browser during CSV upload and never persisted or exported.
- **One-Click Executive Export:** **Generate Report** compiles these selected measures into an A4 print-ready **PDF**, **HTML**, or **PNG** report with manual uploads clearly labelled.
