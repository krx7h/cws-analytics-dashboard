/* ==========================================================================
   Centre for Wildlife Studies (CWS) — Communication Analytics Dashboard
   Pure client-side rendering from docs/data.json (omits unavailable metrics).
   ========================================================================== */

(() => {
  "use strict";

  // Plain-language definitions for every metric's "i" icon
  const METRIC_DEFINITIONS = {
    combined_followers: {
      title: "Combined Followers (Not Unique Audience)",
      body: "Sum of public followers/subscribers across available social platforms. The same person may follow CWS on more than one platform, so this is not a deduplicated unique-person count.",
    },
    total_published_posts: {
      title: "Total Published Posts",
      body: "Cumulative number of public posts or videos published on the platform(s) where this lifetime total is exposed.",
    },
    followers: {
      title: "Followers / Subscribers",
      body: "Total public followers or channel subscribers recorded at the time of collection.",
    },
    following: {
      title: "Following",
      body: "Number of accounts this public profile currently follows.",
    },
    total_posts: {
      title: "Published Posts / Videos",
      body: "Total number of public posts or videos published by this account.",
    },
    total_likes: {
      title: "Total Likes / Reactions (Last 10)",
      body: "Sum of likes or reactions received across up to the 10 most recent public posts.",
    },
    total_comments: {
      title: "Total Comments (Last 10)",
      body: "Sum of public comments received across up to the 10 most recent posts.",
    },
    total_shares: {
      title: "Total Shares / Reposts (Last 10)",
      body: "Sum of public shares or reposts across up to the 10 most recent posts (shown only where the platform exposes share counts).",
    },
    total_views: {
      title: "Total Video Views (Last 10)",
      body: "Sum of public video views across up to the 10 most recent posts/videos where view counts are exposed.",
    },
    total_interactions: {
      title: "Total Interactions (Last 10)",
      body: "Combined likes/reactions, comments, and (where available) shares across up to the 10 most recent posts.",
    },
    avg_likes: {
      title: "Average Likes per Post",
      body: "Total likes across the recent posts divided by the number of recent posts with visible like counts.",
    },
    avg_comments: {
      title: "Average Comments per Post",
      body: "Total comments across the recent posts divided by the number of recent posts with visible comment counts.",
    },
    avg_shares: {
      title: "Average Shares per Post",
      body: "Total shares across the recent posts divided by the number of recent posts with visible share counts.",
    },
    avg_views: {
      title: "Average Views per Post",
      body: "Total views divided by the number of recent posts/videos with public view counts.",
    },
    avg_interactions: {
      title: "Average Interactions per Post",
      body: "Average combined interactions (likes + comments + available shares) per recent post.",
    },
    engagement_rate: {
      title: "Public Engagement Rate",
      body: "Average interactions per recent post divided by total followers, multiplied by 100. Measures how actively the audience engages per post.",
    },
    follower_growth: {
      title: "Follower / Subscriber Growth",
      body: "Net change in followers compared to the previous daily snapshot (appears once at least 2 daily snapshots exist).",
    },
    follower_growth_rate: {
      title: "Follower Growth Rate",
      body: "Percentage change in followers compared to the previous daily snapshot.",
    },
    view_growth_rate: {
      title: "View Growth Rate",
      body: "Percentage change in recent-post total views compared to the previous daily snapshot.",
    },
    engagement_growth_rate: {
      title: "Engagement Growth Rate",
      body: "Percentage change in average interactions per post compared to the previous daily snapshot.",
    },
    posting_frequency: {
      title: "Posting Frequency",
      body: "Estimated publishing pace in posts per week across the timestamps of the recent posts.",
    },
    best_post: {
      title: "Best-Performing Post",
      body: "Recent post with the highest public interactions (or views if interactions are unavailable).",
    },
    lowest_post: {
      title: "Lowest-Performing Post",
      body: "Recent post with the fewest public interactions among the collected posts.",
    },
    content_type_distribution: {
      title: "Content Type Mix",
      body: "Breakdown of the recent posts by format (image, video, reel, short, or text).",
    },
    interactions_chart: {
      title: "Interactions per Recent Post",
      body: "Comparison of public interactions across each of the most recent collected posts.",
    },
    follower_trend: {
      title: "Follower & Engagement Trend",
      body: "Daily progression recorded in history.json once 2 or more daily snapshots are available.",
    },
    audience_distribution: {
      title: "Platform Audience Share",
      body: "Proportion of combined public followers held by each available social platform (not unique people).",
    },
    platform_comparison: {
      title: "Platform Engagement Comparison",
      body: "Side-by-side comparison of public engagement rate and average interactions per post across platforms.",
    },
    google_rating: {
      title: "Overall Google Rating",
      body: "Public star rating (out of 5.0) from Google Maps / Places for CWS.",
    },
    total_reviews: {
      title: "Total Google Reviews",
      body: "Total number of public user reviews on Google for CWS.",
    },
    review_count_growth: {
      title: "Review Count Growth",
      body: "Net new Google reviews added since the previous daily snapshot (requires at least 2 snapshots).",
    },
    rating_trend: {
      title: "Rating Trend",
      body: "Change in overall Google star rating compared to the previous daily snapshot.",
    },
    lighthouse_seo_score: {
      title: "Lighthouse SEO Score",
      body: "Google Lighthouse automated SEO score from 0 to 100 checking crawlability, metadata, and mobile readiness.",
    },
    http_status: {
      title: "HTTP Response Status",
      body: "Server response code for the homepage (200 means healthy and reachable).",
    },
    redirect_count: {
      title: "Redirect Count",
      body: "Number of HTTP redirects before reaching the final homepage URL (0–1 is ideal).",
    },
    https_available: {
      title: "HTTPS Availability",
      body: "Whether the website serves traffic securely over encrypted HTTPS.",
    },
    ssl_valid: {
      title: "SSL Certificate Validity",
      body: "Whether the site's TLS/SSL security certificate is valid and trusted.",
    },
    page_title: {
      title: "Page Title & Length",
      body: "The homepage <title> tag shown in search results. Ideal length is roughly 30–60 characters.",
    },
    meta_description: {
      title: "Meta Description & Length",
      body: "Summary snippet for search engines. Ideal length is roughly 70–160 characters.",
    },
    headings: {
      title: "Heading Structure (H1 / H2 / H3)",
      body: "Counts of H1, H2, and H3 headings on the homepage. Every page should have one clear H1 heading.",
    },
    missing_h1: {
      title: "Missing H1 Check",
      body: "Checks whether the homepage lacks a primary <h1> heading, which helps search engines and screen readers understand the main topic.",
    },
    canonical_url: {
      title: "Canonical URL",
      body: "Self-referencing or preferred URL tag that prevents search engines from indexing duplicate versions of a page.",
    },
    robots_txt: {
      title: "robots.txt Availability",
      body: "Whether /robots.txt exists to guide search engine crawlers cleanly.",
    },
    sitemap: {
      title: "XML Sitemap & URL Count",
      body: "Whether an XML sitemap is published and how many URLs it lists for discovery.",
    },
    crawlable_page_count: {
      title: "Crawlable Pages (from Sitemap)",
      body: "Number of sitemap URLs permitted for crawling under robots.txt rules.",
    },
    indexable: {
      title: "Indexability Status",
      body: "Confirms no 'noindex' directive or robots.txt block prevents search engines from indexing the homepage.",
    },
    internal_link_count: {
      title: "Internal Links",
      body: "Number of hyperlinks on the homepage pointing to other pages within cwsindia.org.",
    },
    external_link_count: {
      title: "External Links",
      body: "Number of hyperlinks on the homepage pointing to external domains.",
    },
    broken_link_count: {
      title: "Broken Links Found",
      body: "Sampled homepage links returning 404/410/5xx errors or failing to resolve.",
    },
    broken_image_count: {
      title: "Broken Images Found",
      body: "Homepage images that failed to load (HTTP 4xx/5xx or connection error).",
    },
    image_alt_coverage: {
      title: "Image Alt Text Coverage",
      body: "Percentage of homepage images that include descriptive alt text for accessibility and image search.",
    },
    schema_org: {
      title: "Schema.org Structured Data",
      body: "Presence of JSON-LD or Microdata helping search engines understand the NGO's organization details.",
    },
    open_graph: {
      title: "Open Graph Metadata",
      body: "Social-sharing tags (og:title, og:description, etc.) controlling link previews on Facebook and LinkedIn.",
    },
    twitter_card: {
      title: "Twitter / X Card Metadata",
      body: "Meta tags controlling how links to cwsindia.org appear when shared on X (Twitter).",
    },
    mobile_viewport: {
      title: "Mobile Viewport Tag",
      body: "Presence of <meta name='viewport'> so the site scales properly on phones and tablets.",
    },
    duplicate_page_titles: {
      title: "Duplicate Page Titles",
      body: "Number of duplicate <title> tags found across up to 50 politely crawled sitemap URLs.",
    },
    duplicate_meta_descriptions: {
      title: "Duplicate Meta Descriptions",
      body: "Number of identical meta descriptions shared across crawled sitemap pages.",
    },
    missing_meta_descriptions: {
      title: "Missing Meta Descriptions",
      body: "Crawled sitemap pages that do not have a meta description tag.",
    },
    clean_url_percentage: {
      title: "URL Structure Cleanliness",
      body: "Percentage of crawled URLs using lowercase, hyphenated paths without query strings or underscores.",
    },
    lighthouse_performance_score: {
      title: "Lighthouse Performance Score",
      body: "Overall speed & Core Web Vitals score (0–100) from Google PageSpeed Insights.",
    },
    mobile_performance_score: {
      title: "Mobile Performance Score",
      body: "Lighthouse performance score (0–100) simulated on a mid-tier mobile device and 4G network.",
    },
    desktop_performance_score: {
      title: "Desktop Performance Score",
      body: "Lighthouse performance score (0–100) simulated on a desktop browser.",
    },
    lighthouse_accessibility_score: {
      title: "Accessibility Score",
      body: "Lighthouse score (0–100) checking color contrast, ARIA labels, alt text, and keyboard usability.",
    },
    lighthouse_best_practices_score: {
      title: "Best Practices Score",
      body: "Lighthouse score (0–100) checking HTTPS, modern APIs, console errors, and security hygiene.",
    },
    page_load_time_ms: {
      title: "Page Load / Interactive Time",
      body: "Time until the page finishes loading or becomes reliably interactive.",
    },
    fcp_ms: {
      title: "First Contentful Paint (FCP)",
      body: "Time until the first text or image becomes visible to the visitor (under 1.8s is good).",
    },
    lcp_ms: {
      title: "Largest Contentful Paint (LCP)",
      body: "Time until the largest main content element finishes rendering (under 2.5s is good).",
    },
    cls: {
      title: "Cumulative Layout Shift (CLS)",
      body: "Visual stability score measuring unexpected page jumps while loading (under 0.1 is good).",
    },
    inp_ms: {
      title: "Interaction to Next Paint (INP)",
      body: "Real-user responsiveness metric from Chrome UX public field data (shown only when sufficient public field data exists).",
    },
    tbt_ms: {
      title: "Total Blocking Time (TBT)",
      body: "Total time the main browser thread was blocked from responding to user input during load (under 200ms is good).",
    },
    ttfb_ms: {
      title: "Time to First Byte (TTFB)",
      body: "Server response time before the browser receives the first byte of HTML (under 800ms is good).",
    },
    speed_index_ms: {
      title: "Speed Index",
      body: "How quickly the visible parts of the page are filled during load (under 3.4s is good).",
    },
    total_page_size_bytes: {
      title: "Total Page Size",
      body: "Total network bytes transferred to load the page.",
    },
    total_http_requests: {
      title: "Total HTTP Requests",
      body: "Total number of network requests (HTML, scripts, styles, images, fonts) made during load.",
    },
    resource_breakdown: {
      title: "Resource Size Breakdown",
      body: "Transfer size split across JavaScript, CSS stylesheets, and Images.",
    },
    unused_js_bytes: {
      title: "Unused JavaScript",
      body: "Estimated transfer bytes that could be saved by deferring or removing unused JavaScript.",
    },
    unused_css_bytes: {
      title: "Unused CSS",
      body: "Estimated transfer bytes that could be saved by removing unused stylesheet rules.",
    },
    render_blocking_count: {
      title: "Render-Blocking Resources",
      body: "Number of scripts or stylesheets delaying first paint, along with potential time savings.",
    },
    resource_compression_score: {
      title: "Resource Compression Efficiency",
      body: "Lighthouse score (0–100%) measuring whether text assets use Gzip/Brotli compression.",
    },
    browser_caching_score: {
      title: "Browser Caching Efficiency",
      body: "Lighthouse score (0–100%) measuring whether static assets use efficient browser cache lifetimes.",
    },
    rp_gross_amount: {
      title: "Gross Donations / Volume",
      body: "Sum of successful (captured/paid) Razorpay transaction amounts from the uploaded CSV export.",
    },
    rp_net_amount: {
      title: "Net Settled Amount",
      body: "Gross successful payments minus Razorpay processing fees and taxes (shown when fee/tax columns exist).",
    },
    rp_success_count: {
      title: "Successful Payments",
      body: "Count of captured, authorized, or paid transactions in the uploaded Razorpay CSV.",
    },
    rp_avg_donation: {
      title: "Average Donation / Payment",
      body: "Mean value of each successful transaction in the uploaded Razorpay CSV.",
    },
    rp_success_rate: {
      title: "Payment Success Rate",
      body: "Percentage of total payment attempts that succeeded (captured/paid vs failed/pending).",
    },
    rp_failed_refunded: {
      title: "Failed & Refunded Transactions",
      body: "Count of transactions marked failed or refunded in the uploaded Razorpay CSV.",
    },
    rp_fees_tax: {
      title: "Total Fees & Tax",
      body: "Total Razorpay gateway fees and GST deducted across successful transactions.",
    },
    rp_unique_donors: {
      title: "Unique Donors / Payers",
      body: "Distinct donor emails or phone contacts across successful payments in the CSV.",
    },
    rp_trend: {
      title: "Donations Over Time",
      body: "Daily or monthly sum of successful Razorpay amounts parsed from transaction timestamps.",
    },
    rp_methods: {
      title: "Payment Method Mix",
      body: "Distribution of successful transactions across UPI, Card, Netbanking, Wallet, and other methods.",
    },
    fd_campaigns_count: {
      title: "Email Campaigns Sent",
      body: "Total number of email campaigns included in the uploaded Flodesk Campaigns CSV.",
    },
    fd_emails_sent: {
      title: "Total Emails Delivered / Sent",
      body: "Sum of recipients or delivered emails across all uploaded Flodesk campaigns.",
    },
    fd_open_rate: {
      title: "Average Open Rate",
      body: "Average percentage of recipients who opened your Flodesk email campaigns.",
    },
    fd_click_rate: {
      title: "Average Click Rate",
      body: "Average percentage of recipients who clicked at least one link in your emails.",
    },
    fd_ctor: {
      title: "Click-to-Open Rate (CTOR)",
      body: "Percentage of openers who clicked a link (total clicks divided by total opens × 100).",
    },
    fd_unsub_rate: {
      title: "Average Unsubscribe Rate",
      body: "Average percentage of recipients who unsubscribed per campaign.",
    },
    fd_sub_total: {
      title: "Total Subscribers",
      body: "Total subscriber rows in the uploaded Flodesk Subscribers CSV.",
    },
    fd_sub_active: {
      title: "Active Subscribers",
      body: "Subscribers currently marked active and eligible to receive emails.",
    },
    fd_sub_inactive: {
      title: "Unsubscribed / Bounced",
      body: "Subscribers marked unsubscribed, bounced, or inactive in the Flodesk export.",
    },
    fd_campaign_chart: {
      title: "Campaign Open & Click Rates",
      body: "Side-by-side comparison of open rate and click rate across your uploaded Flodesk campaigns.",
    },
    fd_segment_chart: {
      title: "Audience Segment Mix",
      body: "Breakdown of subscribers across Flodesk segments or tags.",
    },
    fd_sub_growth: {
      title: "Subscriber Sign-ups Over Time",
      body: "Monthly subscriber additions based on opt-in/created dates in the Flodesk CSV.",
    },
    gsc_clicks: {
      title: "Total Search Clicks",
      body: "Total clicks from Google Search results to cwsindia.org in the uploaded Google Search Console CSV.",
    },
    gsc_impressions: {
      title: "Total Search Impressions",
      body: "Total times cwsindia.org appeared in Google Search results.",
    },
    gsc_ctr: {
      title: "Average Click-Through Rate (CTR)",
      body: "Percentage of Google Search impressions that resulted in a click (Clicks ÷ Impressions × 100).",
    },
    gsc_position: {
      title: "Average Search Position",
      body: "Impression-weighted average ranking position in Google Search results (lower is closer to #1).",
    },
    gsc_trend: {
      title: "Search Clicks & Impressions Over Time",
      body: "Daily trend parsed from the Google Search Console Dates/Chart CSV export.",
    },
    gsc_queries: {
      title: "Top Search Queries",
      body: "Search keywords driving the most clicks to cwsindia.org.",
    },
    gsc_pages: {
      title: "Top Landing Pages",
      body: "Website URLs receiving the most Google Search clicks and impressions.",
    },
    gsc_devices: {
      title: "Search Traffic by Device",
      body: "Click share across Desktop, Mobile, and Tablet devices.",
    },
    gsc_countries: {
      title: "Top Countries in Search",
      body: "Geographic distribution of search clicks and impressions.",
    },
    topic_distribution: {
      title: "Engagement by Conservation Topic",
      body: "Posts grouped automatically by conservation theme or campaign keyword to show which topics drive the highest average interactions.",
    },
    mom_comparison: {
      title: "Month-over-Month Comparison",
      body: "Compares total interactions and engagement rate across archived calendar months in history.json (appears once 2+ months exist).",
    },
    mm_total: {
      title: "Total News Mentions Found",
      body: "Total recent news articles mentioning Centre for Wildlife Studies in public Google News RSS.",
    },
    mm_month: {
      title: "Media Mentions This Month",
      body: "Articles published during the current calendar month.",
    },
    mm_pubs: {
      title: "Unique Publications",
      body: "Number of distinct news outlets covering CWS across the recent mentions.",
    },
    ga4_users: {
      title: "Total / Active Users (Manual)",
      body: "Distinct website visitors recorded by Google Analytics 4 in the uploaded CSV export.",
    },
    ga4_sessions: {
      title: "Sessions (Manual)",
      body: "Total website visits recorded in Google Analytics 4.",
    },
    ga4_engaged_sessions: {
      title: "Engaged Sessions (Manual)",
      body: "Sessions lasting longer than 10 seconds, having a key event, or having 2+ pageviews.",
    },
    ga4_engagement_rate: {
      title: "GA4 Engagement Rate (Manual)",
      body: "Percentage of sessions that were engaged sessions in Google Analytics 4.",
    },
    ga4_views: {
      title: "Pageviews (Manual)",
      body: "Total web page views recorded in Google Analytics 4.",
    },
    ga4_conversions: {
      title: "Key Events / Conversions (Manual)",
      body: "Completed goal actions (e.g., donate clicks, newsletter sign-ups) exported from GA4.",
    },
    ga4_channels: {
      title: "Traffic by Acquisition Channel (Manual)",
      body: "Sessions broken down by GA4 default channel group (Organic Search, Direct, Social, Referral).",
    },
    ga4_pages: {
      title: "Top Pages by Views (Manual)",
      body: "Most viewed website pages from the uploaded GA4 Pages & Screens CSV.",
    },
    ga4_trend: {
      title: "Sessions & Users Over Time (Manual)",
      body: "Daily website traffic trend from the uploaded GA4 CSV.",
    },
  };

  // Recognizable inline SVG brand logos & section icons
  const SECTION_ICONS = {
    overall: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.2" fill="#FF0000"/><polygon points="10 8.8 16.2 12 10 15.2" fill="#FFFFFF"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><defs><linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#F58529"/><stop offset="50%" stop-color="#DD2A7B"/><stop offset="100%" stop-color="#515BD4"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igGrad)"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="#FFFFFF" stroke-width="1.9"/><circle cx="17.3" cy="6.7" r="1.2" fill="#FFFFFF"/></svg>`,
    linkedin: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="4.5" fill="#0A66C2"/><path d="M7.2 9.8h2.5v7.8H7.2V9.8zm1.25-4a1.45 1.45 0 1 1 0 2.9 1.45 1.45 0 0 1 0-2.9zm3.25 4h2.4v1.1h.03c.34-.64 1.15-1.3 2.37-1.3 2.53 0 3 1.67 3 3.84v4.16h-2.5v-3.7c0-.88-.02-2.01-1.23-2.01-1.23 0-1.42.96-1.42 1.95v3.76H11.7V9.8z" fill="#FFFFFF"/></svg>`,
    google_reviews: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285F4"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6C4.7 19.8 8.1 22 12 22z" fill="#34A853"/><path d="M6.4 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H3.1C2.4 8.9 2 10.4 2 12s.4 3.1 1.1 4.5l3.3-2.6z" fill="#FBBC05"/><path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 3 14.7 2 12 2 8.1 2 4.7 4.2 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" fill="#EA4335"/></svg>`,
    media_mentions: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>`,
    seo: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    ga4: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#FFF4E5"/><rect x="5.5" y="13.5" width="3.2" height="5" rx="1.6" fill="#F9AB00"/><rect x="10.4" y="9.5" width="3.2" height="9" rx="1.6" fill="#F9AB00"/><rect x="15.3" y="5.5" width="3.2" height="13" rx="1.6" fill="#E37400"/></svg>`,
    gsc: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="3" width="20" height="18" rx="3.5" fill="#4285F4"/><rect x="5" y="13" width="3" height="5" rx="0.8" fill="#FFFFFF"/><rect x="10.5" y="9" width="3" height="9" rx="0.8" fill="#FBBC05"/><rect x="16" y="6" width="3" height="12" rx="0.8" fill="#34A853"/></svg>`,
    performance: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`,
    razorpay: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#072654"/><path d="M14.6 5.5L8.2 18.5h3.1l2.2-4.7 2.8-2.1-1.7-6.2z" fill="#3395FF"/><path d="M7.2 18.5l2.7-5.6 2.1-1.5-2 7.1H7.2z" fill="#FFFFFF"/></svg>`,
    flodesk: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#2A2623"/><path d="M6.5 8.5h11v7h-11z" fill="none" stroke="#F7F4EE" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.5 9l5.5 4 5.5-4" fill="none" stroke="#DF8260" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };

  let dashboardData = null;
  let historyData = null;
  let currentTabs = [];
  let activeTabId = null;
  let viewMode = "recent"; // "recent" | "monthly"
  let selectedMonth = null;
  let activeCharts = [];
  let activeTooltipTrigger = null;
  let pinnedTooltipTrigger = null;
  let pointerDownOnInfo = false;

  // -------------------------------------------------------------------------
  // Formatting & Value Presence Helpers
  // -------------------------------------------------------------------------

  const hasVal = (v) => v !== undefined && v !== null;

  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtInt(n) {
    return Number(n).toLocaleString("en-IN");
  }

  function fmtNum(n, decimals = 1) {
    return Number(n).toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });
  }

  function fmtBytes(bytes) {
    if (!hasVal(bytes)) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function fmtMs(ms) {
    if (!hasVal(ms)) return "";
    return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`;
  }

  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function fmtShortDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function infoButton(metricKey) {
    if (!METRIC_DEFINITIONS[metricKey]) return "";
    return `<button type="button" class="info-btn" data-metric-key="${escHtml(metricKey)}" aria-label="Definition: ${escHtml(METRIC_DEFINITIONS[metricKey].title)}">i</button>`;
  }

  function sourceBadge({ sourceLabel = "", isManual = false, isSample = false, updatedAt = "" } = {}) {
    const label = sourceLabel || (isSample ? "Sample Data" : isManual ? "Manual CSV" : "Public Data");
    const modeText = isSample ? "Sample" : isManual ? "Manual" : "Auto";
    const badgeCls = isSample ? "sample-badge" : isManual ? "manual-badge" : "auto-badge";
    const modeDesc = isSample
      ? "Sample preview data (not live NGO data)"
      : isManual
      ? "Manual CSV upload"
      : "Automatic daily refresh";
    const timeTitle = updatedAt
      ? ` · ${isSample ? "Sample loaded" : isManual ? "Last uploaded" : "Last refreshed"}: ${fmtDate(updatedAt)}`
      : "";
    const title = `Source: ${label} · ${modeDesc}${timeTitle}`;
    return `<span class="source-badge ${badgeCls}" title="${escHtml(title)}">${escHtml(label)} · ${modeText}</span>`;
  }

  function updatedLine(updatedAt, isManual = false, isSample = false) {
    if (!updatedAt) return "";
    const verb = isSample ? "Sample loaded" : isManual ? "Uploaded" : "Refreshed";
    return `<div class="kpi-sub kpi-updated">${verb}: ${escHtml(fmtDate(updatedAt))}</div>`;
  }

  function renderProvenanceLine({ sourceLabel, isManual = false, isSample = false, updatedAt = "" }) {
    const modeDesc = isSample
      ? "Sample CSV preview (not live NGO data)"
      : isManual
      ? "Manual CSV upload (in-browser)"
      : "Automatic daily refresh (06:00 IST)";
    const timeLabel = isSample ? "Sample loaded" : isManual ? "Last uploaded" : "Last refreshed";
    const timeStr = updatedAt
      ? ` · <span>${timeLabel}: <strong>${escHtml(fmtDate(updatedAt))}</strong></span>`
      : "";
    return `<div class="source-meta-line">${sourceBadge({ sourceLabel, isManual, isSample, updatedAt })}<span>${escHtml(modeDesc)}</span>${timeStr}</div>`;
  }

  function renderSampleBanner(sourceName) {
    return `<div class="sample-banner" role="status"><strong>Sample Data Preview:</strong> Displaying clearly labelled sample ${escHtml(sourceName)} data because a live/exported CSV is not loaded yet. Upload your real export anytime to replace these figures.</div>`;
  }

  function isStoreSample(store) {
    if (!store || typeof store !== "object") return false;
    if (store.isSample) return true;
    return Object.values(store).some((entry) => entry && typeof entry === "object" && entry.isSample);
  }

  function latestUploadedAt(store) {
    if (!store || typeof store !== "object") return "";
    let best = "";
    for (const entry of Object.values(store)) {
      if (entry && entry.uploadedAt && (!best || entry.uploadedAt > best)) {
        best = entry.uploadedAt;
      }
    }
    return best;
  }

  function kpiCard({
    label,
    value,
    metricKey,
    subHtml = "",
    delta = null,
    deltaSuffix = "",
    isManual = false,
    isSample = false,
    sourceLabel = "",
    updatedAt = "",
  }) {
    let deltaBlock = "";
    if (hasVal(delta)) {
      const sign = delta > 0 ? "+" : "";
      const cls = delta > 0 ? "kpi-delta-pos" : delta < 0 ? "kpi-delta-neg" : "";
      deltaBlock = `<div class="kpi-sub ${cls}">${sign}${fmtNum(delta, 2)}${escHtml(deltaSuffix)} vs prior snapshot</div>`;
    }
    return `
      <div class="card kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">${escHtml(label)}</span>
          ${infoButton(metricKey)}
        </div>
        <div class="kpi-value">${escHtml(value)}</div>
        ${deltaBlock}
        ${subHtml ? `<div class="kpi-sub">${subHtml}</div>` : ""}
        <div class="kpi-provenance">
          ${sourceBadge({ sourceLabel, isManual, isSample, updatedAt })}
          ${updatedLine(updatedAt, isManual, isSample)}
        </div>
      </div>
    `;
  }

  function scoreTone(score) {
    if (score >= 90) return { cls: "status-pass", stroke: "var(--pass)", label: "Good" };
    if (score >= 50) return { cls: "status-warn", stroke: "var(--warn)", label: "Needs work" };
    return { cls: "status-fail", stroke: "var(--fail)", label: "Poor" };
  }

  function renderGauge(label, score, metricKey, { sourceLabel = "PageSpeed Insights", isManual = false, updatedAt = "" } = {}) {
    if (!hasVal(score)) return "";
    const radius = 42;
    const circ = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(100, Number(score)));
    const dash = (clamped / 100) * circ;
    const tone = scoreTone(clamped);

    return `
      <div class="card gauge-card">
        <svg class="gauge-svg" viewBox="0 0 104 104" aria-label="${escHtml(label)}: ${clamped} out of 100">
          <circle class="gauge-bg" cx="52" cy="52" r="${radius}"></circle>
          <circle class="gauge-arc" cx="52" cy="52" r="${radius}"
            stroke="${tone.stroke}"
            stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}"></circle>
          <text class="gauge-text" x="52" y="52">${Math.round(clamped)}</text>
        </svg>
        <div class="gauge-label-row">
          <span>${escHtml(label)}</span>
          ${infoButton(metricKey)}
        </div>
        <span class="status-pill ${tone.cls}">${tone.label}</span>
        ${sourceBadge({ sourceLabel, isManual, updatedAt })}
        ${updatedLine(updatedAt, isManual)}
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // Accessible Floating Tooltip ("i" buttons: hover, focus, tap)
  // -------------------------------------------------------------------------

  const tooltipEl = () => document.getElementById("metric-tooltip");

  function showTooltip(btn) {
    const key = btn.getAttribute("data-metric-key");
    const def = METRIC_DEFINITIONS[key];
    if (!def) return;
    const tip = tooltipEl();
    document.getElementById("metric-tooltip-title").textContent = def.title;
    document.getElementById("metric-tooltip-body").textContent = def.body;
    tip.hidden = false;
    activeTooltipTrigger = btn;

    const rect = btn.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const pad = 10;
    let top = rect.bottom + 8;
    if (top + tipRect.height > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - tipRect.height - 8);
    }
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(pad, Math.min(left, window.innerWidth - tipRect.width - pad));

    tip.style.top = `${top}px`;
    tip.style.left = `${left}px`;
  }

  function hideTooltip() {
    const tip = tooltipEl();
    if (tip) tip.hidden = true;
    activeTooltipTrigger = null;
  }

  function bindTooltipEvents() {
    document.addEventListener("pointerdown", (e) => {
      pointerDownOnInfo = Boolean(e.target.closest(".info-btn"));
    });
    document.addEventListener("mouseover", (e) => {
      const btn = e.target.closest(".info-btn");
      if (btn && !pinnedTooltipTrigger) showTooltip(btn);
    });
    document.addEventListener("mouseout", (e) => {
      const btn = e.target.closest(".info-btn");
      if (btn && activeTooltipTrigger === btn && pinnedTooltipTrigger !== btn) {
        hideTooltip();
      }
    });
    document.addEventListener("focusin", (e) => {
      if (pointerDownOnInfo) {
        pointerDownOnInfo = false;
        return;
      }
      const btn = e.target.closest(".info-btn");
      if (btn && !pinnedTooltipTrigger) showTooltip(btn);
    });
    document.addEventListener("focusout", (e) => {
      const btn = e.target.closest(".info-btn");
      if (btn && pinnedTooltipTrigger !== btn) hideTooltip();
    });
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".info-btn");
      if (btn) {
        e.stopPropagation();
        if (pinnedTooltipTrigger === btn && !tooltipEl().hidden) {
          pinnedTooltipTrigger = null;
          hideTooltip();
        } else {
          pinnedTooltipTrigger = btn;
          showTooltip(btn);
        }
      } else {
        pinnedTooltipTrigger = null;
        hideTooltip();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        pinnedTooltipTrigger = null;
        hideTooltip();
      }
    });
  }

  // -------------------------------------------------------------------------
  // Chart.js Management
  // -------------------------------------------------------------------------

  function destroyActiveCharts() {
    for (const c of activeCharts) {
      try { c.destroy(); } catch (_) {}
    }
    activeCharts = [];
  }

  function paletteColors(forceLight = false) {
    const isDark = !forceLight && document.documentElement.getAttribute("data-theme") === "dark";
    return {
      forest: isDark ? "#6eb38c" : "#1f4e3d",
      moss: isDark ? "#8ac9a5" : "#3b7a57",
      terracotta: isDark ? "#df8260" : "#b85d3b",
      sand: isDark ? "#c2b08d" : "#c9a66b",
      slate: isDark ? "#7c9a92" : "#5a766e",
      text: isDark ? "#a1afa6" : "#58655c",
      grid: isDark ? "rgba(255,255,255,0.08)" : "rgba(28,38,32,0.08)",
    };
  }

  function createChart(canvasOrId, config) {
    if (typeof window.Chart !== "function") return null;
    const canvas =
      typeof canvasOrId === "string"
        ? document.getElementById(canvasOrId)
        : canvasOrId;
    if (!canvas) return null;
    const chart = new window.Chart(canvas.getContext("2d"), config);
    activeCharts.push(chart);
    return chart;
  }

  function buildPlatformChartsConfigs(platKey, p, forceLight = false) {
    const pal = paletteColors(forceLight);
    const configs = [];

    // 1. Interactions per recent post
    const posts = Array.isArray(p.recent_posts) ? p.recent_posts : [];
    const postWithEng = posts.filter((x) => hasVal(x.interactions) || hasVal(x.views));
    if (postWithEng.length > 0) {
      const useInteractions = postWithEng.some((x) => hasVal(x.interactions));
      const labels = postWithEng.map((x, idx) =>
        x.published_at ? fmtShortDate(x.published_at) : `Post ${idx + 1}`
      );
      configs.push({
        id: `${platKey}-interactions-chart`,
        title: useInteractions ? "Interactions per Recent Post" : "Views per Recent Post",
        metricKey: "interactions_chart",
        config: {
          type: "bar",
          data: {
            labels: labels.slice().reverse(),
            datasets: [
              {
                label: useInteractions ? "Interactions" : "Views",
                data: postWithEng
                  .map((x) => (useInteractions ? x.interactions ?? 0 : x.views ?? 0))
                  .reverse(),
                backgroundColor: pal.forest,
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: pal.text }, grid: { display: false } },
              y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true },
            },
          },
        },
      });
    }

    // 2. Content-type mix
    const dist = p.content_type_distribution;
    if (dist && Object.keys(dist).length > 0) {
      const entries = Object.entries(dist);
      configs.push({
        id: `${platKey}-content-mix-chart`,
        title: "Content Type Mix",
        metricKey: "content_type_distribution",
        config: {
          type: "doughnut",
          data: {
            labels: entries.map(([k]) => k.charAt(0).toUpperCase() + k.slice(1)),
            datasets: [
              {
                data: entries.map(([, v]) => v),
                backgroundColor: [pal.forest, pal.terracotta, pal.sand, pal.moss, pal.slate],
                borderWidth: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "bottom", labels: { color: pal.text } },
            },
          },
        },
      });
    }

    // 3. Follower trend (only when >= 2 daily snapshots exist)
    const series = Array.isArray(p.history_series) ? p.history_series : [];
    const followerSeries = series.filter((s) => hasVal(s.followers));
    if (followerSeries.length >= 2) {
      configs.push({
        id: `${platKey}-follower-trend-chart`,
        title: "Follower Trend",
        metricKey: "follower_trend",
        config: {
          type: "line",
          data: {
            labels: followerSeries.map((s) => s.date),
            datasets: [
              {
                label: "Followers",
                data: followerSeries.map((s) => s.followers),
                borderColor: pal.terracotta,
                backgroundColor: pal.terracotta,
                tension: 0.25,
                fill: false,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: pal.text }, grid: { display: false } },
              y: { ticks: { color: pal.text }, grid: { color: pal.grid } },
            },
          },
        },
      });
    }

    // 4. Conservation Topic Breakdown
    const topics = Array.isArray(p.topic_distribution) ? p.topic_distribution : [];
    if (topics.length > 0) {
      const hasAvg = topics.some((t) => hasVal(t.avg_interactions));
      configs.push({
        id: `${platKey}-topic-chart`,
        title: hasAvg ? "Avg Interactions by Conservation Topic" : "Posts by Conservation Topic",
        metricKey: "topic_distribution",
        config: {
          type: "bar",
          data: {
            labels: topics.map((t) => `${t.topic} (${t.posts_count})`),
            datasets: [
              {
                label: hasAvg ? "Avg Interactions" : "Posts",
                data: topics.map((t) => (hasAvg ? t.avg_interactions ?? 0 : t.posts_count)),
                backgroundColor: pal.moss,
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: pal.text }, grid: { display: false } },
              y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true },
            },
          },
        },
      });
    }

    return configs;
  }

  function buildOverallChartConfigs(overall, forceLight = false) {
    const pal = paletteColors(forceLight);
    const configs = [];

    const aud = overall.platform_audience_distribution || [];
    if (aud.length > 0) {
      configs.push({
        id: "overall-audience-chart",
        title: "Audience Share by Platform",
        metricKey: "audience_distribution",
        config: {
          type: "doughnut",
          data: {
            labels: aud.map((a) => `${a.label} (${a.share_pct}%)`),
            datasets: [
              {
                data: aud.map((a) => a.followers),
                backgroundColor: [pal.forest, pal.terracotta, pal.sand, pal.moss, pal.slate],
                borderWidth: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "bottom", labels: { color: pal.text } },
            },
          },
        },
      });
    }

    const comp = (overall.platform_engagement_comparison || []).filter(
      (c) => hasVal(c.engagement_rate) || hasVal(c.avg_interactions)
    );
    if (comp.length > 0) {
      const hasRate = comp.some((c) => hasVal(c.engagement_rate));
      configs.push({
        id: "overall-comparison-chart",
        title: hasRate
          ? "Engagement Rate (%) by Platform"
          : "Avg Interactions per Post by Platform",
        metricKey: "platform_comparison",
        config: {
          type: "bar",
          data: {
            labels: comp.map((c) => c.label),
            datasets: [
              {
                label: hasRate ? "Engagement Rate (%)" : "Avg Interactions",
                data: comp.map((c) =>
                  hasRate ? c.engagement_rate ?? 0 : c.avg_interactions ?? 0
                ),
                backgroundColor: [pal.forest, pal.terracotta, pal.moss, pal.sand, pal.slate],
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: pal.text }, grid: { display: false } },
              y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true },
            },
          },
        },
      });
    }

    // Month-over-Month comparison when >= 2 months exist in history.json
    const archives = (historyData && historyData.monthly_archives) || {};
    const monthEntries = Object.entries(archives)
      .filter(([, e]) => e && e.overall && hasVal(e.overall.total_interactions))
      .sort(([a], [b]) => a.localeCompare(b));
    if (viewMode === "monthly" && !forceLight && monthEntries.length >= 2) {
      configs.push({
        id: "overall-mom-chart",
        title: "Month-over-Month Interactions",
        metricKey: "mom_comparison",
        config: {
          type: "bar",
          data: {
            labels: monthEntries.map(([, e]) => e.label || e.month),
            datasets: [
              {
                label: "Total Monthly Interactions",
                data: monthEntries.map(([, e]) => e.overall.total_interactions),
                backgroundColor: pal.forest,
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: pal.text }, grid: { display: false } },
              y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true },
            },
          },
        },
      });
    }

    return configs;
  }

  function renderAlertsHtml(alerts) {
    if (!Array.isArray(alerts) || alerts.length === 0) return "";
    return `
      <div class="card alerts-card">
        <h3>Website &amp; SSL Health Alerts (${alerts.length})</h3>
        <ul class="alerts-list">
          ${alerts
            .map(
              (a) => `<li class="alert-item">
                <span class="status-pill ${a.severity === "critical" ? "status-fail" : "status-warn"}">${escHtml(a.severity === "critical" ? "Critical" : "Warning")}</span>
                <span>${escHtml(a.message)}</span>
              </li>`
            )
            .join("")}
        </ul>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // Section Renderers
  // -------------------------------------------------------------------------

  function getAvailableMonths() {
    const map = {};
    if (dashboardData && dashboardData.current_month) {
      map[dashboardData.current_month] = dashboardData.current_month_label || dashboardData.current_month;
    }
    const archives = (historyData && historyData.monthly_archives) || {};
    Object.entries(archives).forEach(([ym, entry]) => {
      map[ym] = (entry && entry.label) || ym;
    });
    return Object.entries(map)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, label]) => ({ month, label }));
  }

  function renderSubtabControlsHtml() {
    const months = getAvailableMonths();
    const curMonth = selectedMonth || (months[0] && months[0].month) || "";
    const activeMonthObj = months.find((m) => m.month === curMonth);
    const mLabel = activeMonthObj ? activeMonthObj.label : "Current Month";
    const selectHtml =
      viewMode === "monthly" && months.length > 0
        ? `<label class="month-select-wrap">
             <span>Month:</span>
             <select class="month-select" id="month-selector" aria-label="Select month">
               ${months
                 .map(
                   (m) =>
                     `<option value="${escHtml(m.month)}" ${m.month === curMonth ? "selected" : ""}>${escHtml(m.label)}</option>`
                 )
                 .join("")}
             </select>
           </label>`
        : "";

    return `
      <div class="subtab-controls">
        <div class="subtab-bar" role="tablist" aria-label="Time window view">
          <button type="button" class="subtab-btn" role="tab" data-mode="recent" aria-selected="${viewMode === "recent" ? "true" : "false"}">
            Recent Posts (10)
          </button>
          <button type="button" class="subtab-btn" role="tab" data-mode="monthly" aria-selected="${viewMode === "monthly" ? "true" : "false"}">
            Monthly Analytics (${escHtml(mLabel)})
          </button>
        </div>
        ${selectHtml}
      </div>
    `;
  }

  function bindSubtabEvents(container) {
    container.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.getAttribute("data-mode");
        if (nextMode && nextMode !== viewMode) {
          viewMode = nextMode;
          renderActiveTab();
        }
      });
    });
    const sel = container.querySelector("#month-selector");
    if (sel) {
      sel.addEventListener("change", () => {
        selectedMonth = sel.value;
        renderActiveTab();
      });
    }
  }

  function renderOverallTab(container) {
    const months = getAvailableMonths();
    const curMonth = selectedMonth || (months[0] && months[0].month) || null;
    const isMonthly = viewMode === "monthly";
    const archiveMonth = curMonth && historyData && historyData.monthly_archives && historyData.monthly_archives[curMonth];
    const overall = isMonthly
      ? (archiveMonth && archiveMonth.overall) || dashboardData.overall_monthly || dashboardData.overall
      : dashboardData.overall;
    const periodLabel = isMonthly
      ? (archiveMonth && archiveMonth.label) || dashboardData.current_month_label || "Current Month"
      : "Recent 10 Posts";

    const overallUpdatedAt = dashboardData.last_refreshed || "";
    const grUpdatedAt =
      (dashboardData.sources && dashboardData.sources.google_reviews && dashboardData.sources.google_reviews.collected_at) ||
      overallUpdatedAt;
    const overallSource = "Social Platforms";

    const kpis = [];

    if (hasVal(overall.combined_followers)) {
      kpis.push(
        kpiCard({
          label: "Combined Followers",
          value: fmtInt(overall.combined_followers),
          metricKey: "combined_followers",
          subHtml: `<span class="audience-note">Not unique audience</span>`,
          sourceLabel: overallSource,
          updatedAt: overallUpdatedAt,
        })
      );
    }
    if (hasVal(overall.total_published_posts)) {
      kpis.push(
        kpiCard({
          label: "Total Published Posts",
          value: fmtInt(overall.total_published_posts),
          metricKey: "total_published_posts",
          sourceLabel: overallSource,
          updatedAt: overallUpdatedAt,
        })
      );
    }
    if (hasVal(overall.total_interactions)) {
      kpis.push(
        kpiCard({
          label: isMonthly ? `Interactions (${periodLabel})` : "Recent Interactions (All Platforms)",
          value: fmtInt(overall.total_interactions),
          metricKey: "total_interactions",
          sourceLabel: overallSource,
          updatedAt: overallUpdatedAt,
        })
      );
    }
    if (hasVal(overall.total_views)) {
      kpis.push(
        kpiCard({
          label: isMonthly ? `Video Views (${periodLabel})` : "Recent Video Views (All Platforms)",
          value: fmtInt(overall.total_views),
          metricKey: "total_views",
          sourceLabel: overallSource,
          updatedAt: overallUpdatedAt,
        })
      );
    }
    if (hasVal(overall.avg_interactions_per_post)) {
      kpis.push(
        kpiCard({
          label: "Avg Interactions / Post (Mean)",
          value: fmtNum(overall.avg_interactions_per_post, 1),
          metricKey: "avg_interactions",
          sourceLabel: overallSource,
          updatedAt: overallUpdatedAt,
        })
      );
    }
    if (hasVal(overall.avg_engagement_rate)) {
      kpis.push(
        kpiCard({
          label: "Avg Public Engagement Rate",
          value: `${fmtNum(overall.avg_engagement_rate, 2)}%`,
          metricKey: "engagement_rate",
          sourceLabel: overallSource,
          updatedAt: overallUpdatedAt,
        })
      );
    }

    const gr = overall.google_reviews_summary;
    if (gr && hasVal(gr.rating)) {
      kpis.push(
        kpiCard({
          label: "Google Rating",
          value: `${fmtNum(gr.rating, 1)} / 5`,
          metricKey: "google_rating",
          delta: hasVal(gr.rating_trend) ? gr.rating_trend : null,
          subHtml: hasVal(gr.total_reviews)
            ? `${fmtInt(gr.total_reviews)} public reviews`
            : "",
          sourceLabel: "Google Places",
          updatedAt: grUpdatedAt,
        })
      );
    }

    const chartConfigs = buildOverallChartConfigs(overall);

    // Platform summary table
    const comp = overall.platform_engagement_comparison || [];
    const showFollowers = comp.some((r) => hasVal(r.followers));
    const showTotalInt = comp.some((r) => hasVal(r.total_interactions));
    const showAvgInt = comp.some((r) => hasVal(r.avg_interactions));
    const showRate = comp.some((r) => hasVal(r.engagement_rate));

    let tableHtml = "";
    if (comp.length > 0) {
      tableHtml = `
        <div class="card table-card">
          <div class="chart-header" style="margin-bottom:4px;">
            <h3>Platform Breakdown (${escHtml(periodLabel)})</h3>
            <span class="kpi-badges">${sourceBadge({ sourceLabel: overallSource, updatedAt: overallUpdatedAt })}</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Platform</th>
                  ${showFollowers ? `<th><span class="th-inner">Followers ${infoButton("followers")}</span></th>` : ""}
                  ${showTotalInt ? `<th><span class="th-inner">${isMonthly ? "Monthly Interactions" : "Recent Interactions"} ${infoButton("total_interactions")}</span></th>` : ""}
                  ${showAvgInt ? `<th><span class="th-inner">Avg Interactions/Post ${infoButton("avg_interactions")}</span></th>` : ""}
                  ${showRate ? `<th><span class="th-inner">Engagement Rate ${infoButton("engagement_rate")}</span></th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${comp
                  .map(
                    (row) => `
                  <tr>
                    <td><span class="platform-cell"><span class="tab-icon" aria-hidden="true">${SECTION_ICONS[row.platform] || ""}</span><strong>${escHtml(row.label)}</strong></span></td>
                    ${showFollowers ? `<td>${hasVal(row.followers) ? fmtInt(row.followers) : "—"}</td>` : ""}
                    ${showTotalInt ? `<td>${hasVal(row.total_interactions) ? fmtInt(row.total_interactions) : "—"}</td>` : ""}
                    ${showAvgInt ? `<td>${hasVal(row.avg_interactions) ? fmtNum(row.avg_interactions, 1) : "—"}</td>` : ""}
                    ${showRate ? `<td>${hasVal(row.engagement_rate) ? `${fmtNum(row.engagement_rate, 2)}%` : "—"}</td>` : ""}
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const momCount = Object.keys((historyData && historyData.monthly_archives) || {}).length;
    const momBanner =
      isMonthly && momCount < 2
        ? `<div class="info-banner">Month-over-Month comparison charts appear automatically here once at least 2 calendar months are archived in <code>history.json</code>.</div>`
        : "";

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.overall}</span>
            <h2>Overall Public Reach</h2>
          </div>
          <p class="section-subtitle">Cross-platform summary (${escHtml(periodLabel)}) from currently available public sources.</p>
          ${renderProvenanceLine({ sourceLabel: overallSource, updatedAt: overallUpdatedAt })}
        </div>
      </div>
      ${renderSubtabControlsHtml()}
      ${renderAlertsHtml(dashboardData.alerts)}
      ${momBanner}
      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        chartConfigs.length
          ? `<div class="chart-grid">${chartConfigs
              .map(
                (c) => `
            <div class="card chart-card">
              <div class="chart-header">
                <h3>${escHtml(c.title)}</h3>
                <span class="kpi-badges">${sourceBadge({ sourceLabel: overallSource, updatedAt: overallUpdatedAt })}${infoButton(c.metricKey)}</span>
              </div>
              <div class="chart-canvas-wrap"><canvas id="${escHtml(c.id)}"></canvas></div>
            </div>`
              )
              .join("")}</div>`
          : ""
      }
      ${tableHtml}
      ${buildConnectedSourcesHtml()}
    `;

    bindSubtabEvents(container);
    bindConnectedSourcesEvents(container);
    for (const c of chartConfigs) {
      createChart(c.id, c.config);
    }
  }

  function renderPostHighlight(post, kind, { sourceLabel = "", updatedAt = "" } = {}) {
    if (!post) return "";
    const isBest = kind === "best";
    const stats = [];
    if (hasVal(post.interactions)) stats.push(`${fmtInt(post.interactions)} interactions`);
    if (hasVal(post.likes)) stats.push(`${fmtInt(post.likes)} likes`);
    if (hasVal(post.comments)) stats.push(`${fmtInt(post.comments)} comments`);
    if (hasVal(post.shares)) stats.push(`${fmtInt(post.shares)} shares`);
    if (hasVal(post.views)) stats.push(`${fmtInt(post.views)} views`);
    if (post.content_type) stats.push(post.content_type);
    if (post.published_at) stats.push(fmtShortDate(post.published_at));

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="highlight-badge ${isBest ? "badge-best" : "badge-low"}">
            ${isBest ? "Best-Performing Post" : "Lowest-Performing Post"}
          </span>
          <span class="kpi-badges">
            ${sourceBadge({ sourceLabel, updatedAt })}
            ${infoButton(isBest ? "best_post" : "lowest_post")}
          </span>
        </div>
        <p class="highlight-title">
          ${
            post.url
              ? `<a href="${escHtml(post.url)}" target="_blank" rel="noopener noreferrer">${escHtml(post.title || "View post")}</a>`
              : escHtml(post.title || "Post")
          }
        </p>
        <div class="highlight-meta">${stats.map((s) => `<span>${escHtml(s)}</span>`).join("")}</div>
        ${updatedLine(updatedAt, false)}
      </div>
    `;
  }

  function renderSocialTab(container, platKey, basePlatform) {
    const months = getAvailableMonths();
    const curMonth = selectedMonth || (months[0] && months[0].month) || null;
    const isMonthly = viewMode === "monthly";
    const archiveMonth = curMonth && historyData && historyData.monthly_archives && historyData.monthly_archives[curMonth];
    const p = isMonthly
      ? (archiveMonth && archiveMonth.sources && archiveMonth.sources[platKey]) || basePlatform.monthly || basePlatform
      : basePlatform;
    const scopeTag = isMonthly ? p.month_label || (archiveMonth && archiveMonth.label) || "Current Month" : "Last 10";
    const sourceLabel =
      platKey === "youtube"
        ? basePlatform.source_mode === "public_rss"
          ? "YouTube RSS"
          : "YouTube API"
        : platKey === "instagram"
        ? "Instagram Public"
        : platKey === "linkedin"
        ? "LinkedIn Public"
        : basePlatform.label || platKey;
    const platUpdatedAt = basePlatform.collected_at || dashboardData.last_refreshed || "";

    const kpis = [];
    const add = (cond, cfg) => {
      if (cond) kpis.push(kpiCard({ sourceLabel, updatedAt: platUpdatedAt, ...cfg }));
    };

    add(hasVal(p.followers), {
      label: platKey === "youtube" ? "Subscribers" : "Followers",
      value: fmtInt(p.followers),
      metricKey: "followers",
      delta: hasVal(p.follower_growth) ? p.follower_growth : null,
      subHtml: hasVal(p.follower_growth_rate)
        ? `Growth rate: ${p.follower_growth_rate > 0 ? "+" : ""}${fmtNum(p.follower_growth_rate, 2)}%`
        : "",
    });
    add(hasVal(p.following), {
      label: "Following",
      value: fmtInt(p.following),
      metricKey: "following",
    });
    add(hasVal(p.total_posts), {
      label: platKey === "youtube" ? "Total Videos" : "Total Posts",
      value: fmtInt(p.total_posts),
      metricKey: "total_posts",
    });
    if (isMonthly && hasVal(p.recent_posts_count)) {
      add(true, {
        label: `Posts in ${scopeTag}`,
        value: fmtInt(p.recent_posts_count),
        metricKey: "total_posts",
      });
    }
    add(hasVal(p.engagement_rate), {
      label: "Public Engagement Rate",
      value: `${fmtNum(p.engagement_rate, 2)}%`,
      metricKey: "engagement_rate",
      delta: hasVal(p.engagement_growth_rate) ? p.engagement_growth_rate : null,
      deltaSuffix: "%",
    });
    add(hasVal(p.posting_frequency), {
      label: "Posting Frequency",
      value: `${fmtNum(p.posting_frequency, 1)} / wk`,
      metricKey: "posting_frequency",
    });
    add(hasVal(p.total_interactions), {
      label: `Total Interactions (${scopeTag})`,
      value: fmtInt(p.total_interactions),
      metricKey: "total_interactions",
      subHtml: hasVal(p.avg_interactions)
        ? `Avg ${fmtNum(p.avg_interactions, 1)} per post`
        : "",
    });
    add(hasVal(p.total_likes), {
      label: `Total Likes (${scopeTag})`,
      value: fmtInt(p.total_likes),
      metricKey: "total_likes",
      subHtml: hasVal(p.avg_likes) ? `Avg ${fmtNum(p.avg_likes, 1)} per post` : "",
    });
    add(hasVal(p.total_comments), {
      label: `Total Comments (${scopeTag})`,
      value: fmtInt(p.total_comments),
      metricKey: "total_comments",
      subHtml: hasVal(p.avg_comments) ? `Avg ${fmtNum(p.avg_comments, 1)} per post` : "",
    });
    add(hasVal(p.total_shares), {
      label: `Total Shares (${scopeTag})`,
      value: fmtInt(p.total_shares),
      metricKey: "total_shares",
      subHtml: hasVal(p.avg_shares) ? `Avg ${fmtNum(p.avg_shares, 1)} per post` : "",
    });
    add(hasVal(p.total_views), {
      label: `Total Video Views (${scopeTag})`,
      value: fmtInt(p.total_views),
      metricKey: "total_views",
      delta: hasVal(p.view_growth_rate) ? p.view_growth_rate : null,
      deltaSuffix: "%",
      subHtml: hasVal(p.avg_views) ? `Avg ${fmtInt(Math.round(p.avg_views))} per video` : "",
    });
    add(hasVal(p.follower_growth_rate) && !hasVal(p.followers), {
      label: "Follower Growth Rate",
      value: `${p.follower_growth_rate > 0 ? "+" : ""}${fmtNum(p.follower_growth_rate, 2)}%`,
      metricKey: "follower_growth_rate",
    });

    const chartConfigs = buildPlatformChartsConfigs(platKey, p);
    const posts = Array.isArray(p.recent_posts) ? p.recent_posts : [];
    const hasHistory = Array.isArray(p.history_series) && p.history_series.length >= 2;

    const postsTilesHtml = posts.length
      ? `
      <div class="posts-section-head" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <h3>${isMonthly ? `Posts in ${escHtml(scopeTag)} (${posts.length})` : `Recent Posts (${posts.length})`}</h3>
        ${sourceBadge({ sourceLabel, updatedAt: platUpdatedAt })}
      </div>
      <div class="post-tiles-grid">
        ${posts
          .map((post) => {
            const chips = [];
            if (hasVal(post.likes)) chips.push(`<span class="metric-chip"><strong>${fmtInt(post.likes)}</strong> likes</span>`);
            if (hasVal(post.comments)) chips.push(`<span class="metric-chip"><strong>${fmtInt(post.comments)}</strong> comments</span>`);
            if (hasVal(post.shares)) chips.push(`<span class="metric-chip"><strong>${fmtInt(post.shares)}</strong> shares</span>`);
            if (hasVal(post.views)) chips.push(`<span class="metric-chip"><strong>${fmtInt(post.views)}</strong> views</span>`);
            if (hasVal(post.interactions)) chips.push(`<span class="metric-chip metric-chip-accent"><strong>${fmtInt(post.interactions)}</strong> interactions</span>`);

            const thumbHtml = post.thumbnail_url
              ? `<img class="post-thumb-img" src="${escHtml(post.thumbnail_url)}" alt="${escHtml(post.title || "Post thumbnail")}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
                 <div class="post-thumb-fallback" style="display:none;">${SECTION_ICONS[platKey] || ""}<span>Preview unavailable</span></div>`
              : `<div class="post-thumb-fallback">${SECTION_ICONS[platKey] || ""}<span>${escHtml((post.content_type || "post").toUpperCase())}</span></div>`;

            const titleInner = post.url
              ? `<a href="${escHtml(post.url)}" target="_blank" rel="noopener noreferrer">${escHtml(post.title || "View post")}</a>`
              : escHtml(post.title || "Post");

            return `
              <article class="post-tile">
                <div class="post-thumb-wrap">
                  ${thumbHtml}
                  ${post.content_type ? `<span class="post-type-pill">${escHtml(post.content_type)}</span>` : ""}
                </div>
                <div class="post-tile-body">
                  <div>
                    ${post.topic ? `<span class="post-topic-tag">${escHtml(post.topic)}</span>` : ""}
                    ${post.published_at ? `<div class="post-tile-date">${escHtml(fmtShortDate(post.published_at))}</div>` : ""}
                    <h4 class="post-tile-title">${titleInner}</h4>
                  </div>
                  ${chips.length ? `<div class="post-tile-metrics">${chips.join("")}</div>` : ""}
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `
      : isMonthly
      ? `<div class="card state-card"><p>No public posts or videos published in ${escHtml(scopeTag)} yet.</p></div>`
      : "";

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS[platKey] || ""}</span>
            <h2>${escHtml(p.label || platKey)}</h2>
          </div>
          <p class="section-subtitle">
            ${p.profile_url ? `<a href="${escHtml(p.profile_url)}" target="_blank" rel="noopener noreferrer">${escHtml(p.profile_url)}</a>` : ""}
            ${p.source_mode === "public_rss" ? ` · Collected via public RSS feed (add <code>YOUTUBE_API_KEY</code> for likes, comments &amp; exact counts)` : ""}
          </p>
          ${renderProvenanceLine({ sourceLabel, updatedAt: platUpdatedAt })}
        </div>
      </div>
      ${renderSubtabControlsHtml()}
      ${
        basePlatform.stale
          ? `<div class="stale-banner">Latest collection failed for this platform; showing the last successful snapshot from ${escHtml(fmtDate(basePlatform.collected_at))}.</div>`
          : ""
      }
      ${
        !hasHistory
          ? `<div class="info-banner">Daily change (+numbers / +points) and growth trend charts appear automatically once at least 2 daily snapshots exist in <code>history.json</code>.</div>`
          : ""
      }
      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        p.best_post || p.lowest_post
          ? `<div class="highlight-grid">${renderPostHighlight(p.best_post, "best", { sourceLabel, updatedAt: platUpdatedAt })}${renderPostHighlight(p.lowest_post, "lowest", { sourceLabel, updatedAt: platUpdatedAt })}</div>`
          : ""
      }
      ${
        chartConfigs.length
          ? `<div class="chart-grid">${chartConfigs
              .map(
                (c) => `
            <div class="card chart-card">
              <div class="chart-header">
                <h3>${escHtml(c.title)}</h3>
                <span class="kpi-badges">${sourceBadge({ sourceLabel, updatedAt: platUpdatedAt })}${infoButton(c.metricKey)}</span>
              </div>
              <div class="chart-canvas-wrap"><canvas id="${escHtml(c.id)}"></canvas></div>
            </div>`
              )
              .join("")}</div>`
          : ""
      }
      ${postsTilesHtml}
    `;

    bindSubtabEvents(container);
    for (const c of chartConfigs) {
      createChart(c.id, c.config);
    }
  }

  function renderGoogleReviewsTab(container, gr) {
    const grSource = "Google Places";
    const grUpdatedAt = gr.collected_at || dashboardData.last_refreshed || "";
    const kpis = [];
    if (hasVal(gr.rating)) {
      kpis.push(
        kpiCard({
          label: "Overall Rating",
          value: `${fmtNum(gr.rating, 1)} / 5.0`,
          metricKey: "google_rating",
          delta: hasVal(gr.rating_trend) ? gr.rating_trend : null,
          sourceLabel: grSource,
          updatedAt: grUpdatedAt,
        })
      );
    }
    if (hasVal(gr.total_reviews)) {
      kpis.push(
        kpiCard({
          label: "Total Reviews",
          value: fmtInt(gr.total_reviews),
          metricKey: "total_reviews",
          delta: hasVal(gr.review_count_growth) ? gr.review_count_growth : null,
          sourceLabel: grSource,
          updatedAt: grUpdatedAt,
        })
      );
    }
    if (hasVal(gr.review_count_growth)) {
      kpis.push(
        kpiCard({
          label: "Review Count Growth",
          value: `${gr.review_count_growth > 0 ? "+" : ""}${fmtInt(gr.review_count_growth)}`,
          metricKey: "review_count_growth",
          sourceLabel: grSource,
          updatedAt: grUpdatedAt,
        })
      );
    }
    if (hasVal(gr.rating_trend)) {
      kpis.push(
        kpiCard({
          label: "Rating Trend",
          value: `${gr.rating_trend > 0 ? "+" : ""}${fmtNum(gr.rating_trend, 2)}`,
          metricKey: "rating_trend",
          sourceLabel: grSource,
          updatedAt: grUpdatedAt,
        })
      );
    }

    const series = Array.isArray(gr.history_series) ? gr.history_series : [];
    const hasTrendChart = series.length >= 2;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.google_reviews}</span>
            <h2>Google Reviews</h2>
          </div>
          <p class="section-subtitle">
            ${escHtml(gr.place_name || "Centre for Wildlife Studies")}
            ${gr.maps_url ? ` · <a href="${escHtml(gr.maps_url)}" target="_blank" rel="noopener noreferrer">View on Google Maps</a>` : ""}
          </p>
          ${renderProvenanceLine({ sourceLabel: grSource, updatedAt: grUpdatedAt })}
        </div>
      </div>
      ${
        gr.stale
          ? `<div class="stale-banner">Showing last successful Google Places snapshot from ${escHtml(fmtDate(gr.collected_at))}.</div>`
          : ""
      }
      <div class="kpi-grid">${kpis.join("")}</div>
      ${
        hasTrendChart
          ? `<div class="chart-grid">
              <div class="card chart-card">
                <div class="chart-header">
                  <h3>Rating &amp; Review Count Trend</h3>
                  <span class="kpi-badges">${sourceBadge({ sourceLabel: grSource, updatedAt: grUpdatedAt })}${infoButton("rating_trend")}</span>
                </div>
                <div class="chart-canvas-wrap"><canvas id="gr-trend-chart"></canvas></div>
              </div>
            </div>`
          : ""
      }
    `;

    if (hasTrendChart) {
      const pal = paletteColors();
      createChart("gr-trend-chart", {
        type: "line",
        data: {
          labels: series.map((s) => s.date),
          datasets: [
            {
              label: "Rating",
              data: series.map((s) => s.rating),
              borderColor: pal.terracotta,
              backgroundColor: pal.terracotta,
              yAxisID: "yRating",
              tension: 0.25,
            },
            {
              label: "Total Reviews",
              data: series.map((s) => s.total_reviews),
              borderColor: pal.forest,
              backgroundColor: pal.forest,
              yAxisID: "yCount",
              tension: 0.25,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom", labels: { color: pal.text } } },
          scales: {
            x: { ticks: { color: pal.text }, grid: { display: false } },
            yRating: {
              type: "linear",
              position: "left",
              min: 1,
              max: 5,
              ticks: { color: pal.text },
              grid: { color: pal.grid },
            },
            yCount: {
              type: "linear",
              position: "right",
              ticks: { color: pal.text },
              grid: { display: false },
            },
          },
        },
      });
    }
  }

  function buildSeoChecksList(seo) {
    const checks = [];
    const add = (label, value, status, statusLabel, metricKey) => {
      checks.push({ label, value, status, statusLabel, metricKey });
    };

    if (hasVal(seo.http_status)) {
      const ok = seo.http_status >= 200 && seo.http_status < 300;
      add("HTTP Response Status", String(seo.http_status), ok ? "pass" : "fail", ok ? "Pass" : "Fail", "http_status");
    }
    if (hasVal(seo.https_available)) {
      add("HTTPS Availability", seo.https_available ? "Enabled" : "Not HTTPS", seo.https_available ? "pass" : "fail", seo.https_available ? "Pass" : "Fail", "https_available");
    }
    if (hasVal(seo.ssl_valid)) {
      const days = hasVal(seo.ssl_expiry_days) ? ` (${seo.ssl_expiry_days} days remaining)` : "";
      const warn = seo.ssl_valid && hasVal(seo.ssl_expiry_days) && seo.ssl_expiry_days < 21;
      add(
        "SSL Certificate",
        (seo.ssl_valid ? "Valid" : "Invalid") + days,
        !seo.ssl_valid ? "fail" : warn ? "warn" : "pass",
        !seo.ssl_valid ? "Fail" : warn ? "Expiring Soon" : "Pass",
        "ssl_valid"
      );
    }
    if (hasVal(seo.redirect_count)) {
      add(
        "Homepage Redirects",
        `${seo.redirect_count} redirect(s)`,
        seo.redirect_count <= 1 ? "pass" : "warn",
        seo.redirect_count <= 1 ? "Pass" : "Warn",
        "redirect_count"
      );
    }
    if (hasVal(seo.page_title)) {
      const len = seo.page_title_length;
      const good = len >= 30 && len <= 65;
      add(
        "Page Title",
        `${seo.page_title} (${len} chars)`,
        good ? "pass" : "warn",
        good ? "Pass" : "Length Warn",
        "page_title"
      );
    }
    if (hasVal(seo.meta_description)) {
      const len = seo.meta_description_length;
      const good = len >= 70 && len <= 165;
      add(
        "Meta Description",
        `${seo.meta_description.slice(0, 120)}${seo.meta_description.length > 120 ? "…" : ""} (${len} chars)`,
        good ? "pass" : "warn",
        good ? "Pass" : "Length Warn",
        "meta_description"
      );
    }
    if (hasVal(seo.missing_h1)) {
      add(
        "Homepage H1 Heading",
        seo.missing_h1 ? "Missing H1 on homepage" : `${seo.h1_count} H1 tag(s)`,
        seo.missing_h1 ? "warn" : seo.h1_count === 1 ? "pass" : "warn",
        seo.missing_h1 ? "Warn (Missing)" : seo.h1_count === 1 ? "Pass" : "Multiple H1s",
        "missing_h1"
      );
    }
    if (hasVal(seo.h2_count) || hasVal(seo.h3_count)) {
      add(
        "Subheading Structure",
        `H1: ${seo.h1_count ?? 0} · H2: ${seo.h2_count ?? 0} · H3: ${seo.h3_count ?? 0}`,
        (seo.h2_count ?? 0) > 0 ? "pass" : "warn",
        (seo.h2_count ?? 0) > 0 ? "Pass" : "Warn",
        "headings"
      );
    }
    if (hasVal(seo.canonical_url)) {
      add("Canonical URL", seo.canonical_url, "pass", "Pass", "canonical_url");
    }
    if (hasVal(seo.mobile_viewport)) {
      add(
        "Mobile Viewport Tag",
        seo.mobile_viewport ? "Configured" : "Missing",
        seo.mobile_viewport ? "pass" : "fail",
        seo.mobile_viewport ? "Pass" : "Fail",
        "mobile_viewport"
      );
    }
    if (hasVal(seo.indexable)) {
      add(
        "Indexability",
        seo.indexable ? "Indexable by search engines" : "Blocked / Noindex",
        seo.indexable ? "pass" : "fail",
        seo.indexable ? "Pass" : "Fail",
        "indexable"
      );
    }
    if (hasVal(seo.robots_txt_available)) {
      add(
        "robots.txt",
        seo.robots_txt_available ? "Available" : "Missing",
        seo.robots_txt_available ? "pass" : "warn",
        seo.robots_txt_available ? "Pass" : "Warn",
        "robots_txt"
      );
    }
    if (hasVal(seo.sitemap_available)) {
      const extra = hasVal(seo.sitemap_url_count) ? ` (${fmtInt(seo.sitemap_url_count)} URLs)` : "";
      add(
        "XML Sitemap",
        (seo.sitemap_available ? "Available" : "Missing") + extra,
        seo.sitemap_available ? "pass" : "warn",
        seo.sitemap_available ? "Pass" : "Warn",
        "sitemap"
      );
    }
    if (hasVal(seo.broken_link_count)) {
      add(
        "Broken Links (Sampled)",
        `${seo.broken_link_count} broken`,
        seo.broken_link_count === 0 ? "pass" : "fail",
        seo.broken_link_count === 0 ? "Pass" : "Fail",
        "broken_link_count"
      );
    }
    if (hasVal(seo.broken_image_count)) {
      add(
        "Broken Images (Homepage)",
        `${seo.broken_image_count} broken`,
        seo.broken_image_count === 0 ? "pass" : "fail",
        seo.broken_image_count === 0 ? "Pass" : "Fail",
        "broken_image_count"
      );
    }
    if (hasVal(seo.image_alt_coverage)) {
      const cov = seo.image_alt_coverage;
      add(
        "Image Alt Text Coverage",
        `${fmtNum(cov, 1)}% (${seo.image_count} images)`,
        cov >= 90 ? "pass" : cov >= 60 ? "warn" : "fail",
        cov >= 90 ? "Pass" : cov >= 60 ? "Warn" : "Low Coverage",
        "image_alt_coverage"
      );
    }
    if (hasVal(seo.schema_org_present)) {
      const types = Array.isArray(seo.schema_org_types) ? ` (${seo.schema_org_types.join(", ")})` : "";
      add(
        "Schema.org Structured Data",
        (seo.schema_org_present ? "Detected" : "Not found") + types,
        seo.schema_org_present ? "pass" : "warn",
        seo.schema_org_present ? "Pass" : "Warn",
        "schema_org"
      );
    }
    if (hasVal(seo.open_graph_present)) {
      add(
        "Open Graph Metadata",
        seo.open_graph_present ? `Present (${seo.open_graph_tags_count} tags)` : "Missing",
        seo.open_graph_present ? "pass" : "warn",
        seo.open_graph_present ? "Pass" : "Warn",
        "open_graph"
      );
    }
    if (hasVal(seo.twitter_card_present)) {
      add(
        "Twitter / X Card Metadata",
        seo.twitter_card_present
          ? `Present${seo.twitter_card_type ? ` (${seo.twitter_card_type})` : ""}`
          : "Missing",
        seo.twitter_card_present ? "pass" : "warn",
        seo.twitter_card_present ? "Pass" : "Warn",
        "twitter_card"
      );
    }
    if (hasVal(seo.duplicate_page_titles)) {
      add(
        `Duplicate Page Titles (${seo.crawled_pages_count} crawled)`,
        `${seo.duplicate_page_titles} duplicate(s)`,
        seo.duplicate_page_titles === 0 ? "pass" : "warn",
        seo.duplicate_page_titles === 0 ? "Pass" : "Warn",
        "duplicate_page_titles"
      );
    }
    if (hasVal(seo.duplicate_meta_descriptions)) {
      add(
        `Duplicate Meta Descriptions (${seo.crawled_pages_count} crawled)`,
        `${seo.duplicate_meta_descriptions} duplicate(s)`,
        seo.duplicate_meta_descriptions === 0 ? "pass" : "warn",
        seo.duplicate_meta_descriptions === 0 ? "Pass" : "Warn",
        "duplicate_meta_descriptions"
      );
    }
    if (hasVal(seo.missing_meta_descriptions)) {
      add(
        `Missing Meta Descriptions (${seo.crawled_pages_count} crawled)`,
        `${seo.missing_meta_descriptions} page(s)`,
        seo.missing_meta_descriptions === 0 ? "pass" : "warn",
        seo.missing_meta_descriptions === 0 ? "Pass" : "Warn",
        "missing_meta_descriptions"
      );
    }
    if (hasVal(seo.clean_url_percentage)) {
      const pct = seo.clean_url_percentage;
      add(
        "URL Structure Cleanliness",
        `${fmtNum(pct, 1)}% clean URLs`,
        pct >= 90 ? "pass" : "warn",
        pct >= 90 ? "Pass" : "Warn",
        "clean_url_percentage"
      );
    }

    return checks;
  }

  function buildSeoFixList(seo) {
    const fixes = [];
    if (seo.missing_h1 === true) {
      fixes.push({ text: "Add a single primary <h1> heading to the homepage (https://cwsindia.org/)." });
    }
    if (hasVal(seo.ssl_expiry_days) && seo.ssl_expiry_days <= 45) {
      fixes.push({ text: `Renew SSL certificate soon (${seo.ssl_expiry_days} days remaining).` });
    }
    if (Array.isArray(seo.broken_links) && seo.broken_links.length > 0) {
      fixes.push({
        text: `Fix ${seo.broken_links.length} broken link(s) found on the homepage.`,
        urls: seo.broken_links.map((b) => `${b.url} (status: ${b.status})`),
      });
    }
    if (Array.isArray(seo.broken_images) && seo.broken_images.length > 0) {
      fixes.push({
        text: `Fix ${seo.broken_images.length} broken image(s) on the homepage.`,
        urls: seo.broken_images.map((b) => `${b.url} (status: ${b.status})`),
      });
    }
    if (Array.isArray(seo.images_missing_alt_urls) && seo.images_missing_alt_urls.length > 0) {
      fixes.push({
        text: `Add descriptive alt text to ${seo.images_missing_alt_urls.length} homepage image(s) (currently ${fmtNum(seo.image_alt_coverage, 1)}% coverage).`,
        urls: seo.images_missing_alt_urls,
      });
    }
    if (hasVal(seo.page_title_length) && (seo.page_title_length < 30 || seo.page_title_length > 65)) {
      fixes.push({ text: `Adjust homepage <title> length (${seo.page_title_length} chars; recommended 30–65 chars).` });
    }
    if (hasVal(seo.meta_description_length) && (seo.meta_description_length < 70 || seo.meta_description_length > 165)) {
      fixes.push({ text: `Shorten/tune homepage meta description (${seo.meta_description_length} chars; recommended 70–160 chars).` });
    }
    if (Array.isArray(seo.missing_meta_description_urls) && seo.missing_meta_description_urls.length > 0) {
      fixes.push({
        text: `Add meta descriptions to ${seo.missing_meta_description_urls.length} crawled page(s).`,
        urls: seo.missing_meta_description_urls,
      });
    }
    return fixes;
  }

  function renderSeoTab(container, seo) {
    const seoSource = "Website SEO";
    const seoUpdatedAt = seo.collected_at || dashboardData.last_refreshed || "";
    const perfUpdatedAt =
      (dashboardData.sources && dashboardData.sources.performance && dashboardData.sources.performance.collected_at) ||
      seoUpdatedAt;

    const kpis = [];
    if (hasVal(seo.sitemap_url_count)) {
      kpis.push(
        kpiCard({
          label: "Sitemap URLs",
          value: fmtInt(seo.sitemap_url_count),
          metricKey: "sitemap",
          sourceLabel: seoSource,
          updatedAt: seoUpdatedAt,
        })
      );
    }
    if (hasVal(seo.crawlable_page_count)) {
      kpis.push(
        kpiCard({
          label: "Crawlable Pages",
          value: fmtInt(seo.crawlable_page_count),
          metricKey: "crawlable_page_count",
          sourceLabel: seoSource,
          updatedAt: seoUpdatedAt,
        })
      );
    }
    if (hasVal(seo.internal_link_count)) {
      kpis.push(
        kpiCard({
          label: "Homepage Internal Links",
          value: fmtInt(seo.internal_link_count),
          metricKey: "internal_link_count",
          sourceLabel: seoSource,
          updatedAt: seoUpdatedAt,
        })
      );
    }
    if (hasVal(seo.external_link_count)) {
      kpis.push(
        kpiCard({
          label: "Homepage External Links",
          value: fmtInt(seo.external_link_count),
          metricKey: "external_link_count",
          sourceLabel: seoSource,
          updatedAt: seoUpdatedAt,
        })
      );
    }
    if (hasVal(seo.image_alt_coverage)) {
      kpis.push(
        kpiCard({
          label: "Image Alt Coverage",
          value: `${fmtNum(seo.image_alt_coverage, 1)}%`,
          metricKey: "image_alt_coverage",
          sourceLabel: seoSource,
          updatedAt: seoUpdatedAt,
        })
      );
    }

    const checks = buildSeoChecksList(seo);
    const fixes = buildSeoFixList(seo);
    const gaugeHtml = hasVal(seo.lighthouse_seo_score)
      ? `<div class="gauge-grid">${renderGauge("Lighthouse SEO", seo.lighthouse_seo_score, "lighthouse_seo_score", { sourceLabel: "PageSpeed Insights", updatedAt: perfUpdatedAt })}</div>`
      : "";

    const fixCardHtml = fixes.length
      ? `
      <div class="card seo-fix-card">
        <div class="seo-fix-header">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3>Actionable Developer Fix List (${fixes.length})</h3>
            ${sourceBadge({ sourceLabel: seoSource, updatedAt: seoUpdatedAt })}
          </div>
          <button type="button" class="btn btn-secondary" id="copy-seo-fixes-btn">Copy Fix Checklist</button>
        </div>
        <ol class="seo-fix-list">
          ${fixes
            .map(
              (f) => `<li>
                <span>${escHtml(f.text)}</span>
                ${
                  f.urls && f.urls.length
                    ? `<details class="seo-fix-details">
                         <summary>Show ${f.urls.length} affected URL(s)</summary>
                         <ul class="seo-fix-urls">${f.urls.map((u) => `<li>${escHtml(u)}</li>`).join("")}</ul>
                       </details>`
                    : ""
                }
              </li>`
            )
            .join("")}
        </ol>
      </div>
    `
      : "";

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.seo}</span>
            <h2>Website SEO Audit</h2>
          </div>
          <p class="section-subtitle"><a href="${escHtml(seo.url || "https://cwsindia.org/")}" target="_blank" rel="noopener noreferrer">${escHtml(seo.url || "https://cwsindia.org/")}</a></p>
          ${renderProvenanceLine({ sourceLabel: seoSource, updatedAt: seoUpdatedAt })}
        </div>
      </div>
      ${
        seo.stale
          ? `<div class="stale-banner">Showing last successful SEO snapshot from ${escHtml(fmtDate(seo.collected_at))}.</div>`
          : ""
      }
      ${renderAlertsHtml(dashboardData.alerts)}
      ${gaugeHtml}
      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${fixCardHtml}
      <div class="card table-card">
        <div class="chart-header" style="margin-bottom:4px;">
          <h3>SEO Health Checks</h3>
          <span class="kpi-badges">${sourceBadge({ sourceLabel: seoSource, updatedAt: seoUpdatedAt })}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Check</th>
                <th>Observed Result</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${checks
                .map(
                  (c) => `
                <tr>
                  <td><span class="th-inner">${escHtml(c.label)} ${infoButton(c.metricKey)}</span></td>
                  <td>${escHtml(c.value)}</td>
                  <td><span class="status-pill status-${c.status}">${escHtml(c.statusLabel)}</span></td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const copyBtn = document.getElementById("copy-seo-fixes-btn");
    if (copyBtn && fixes.length) {
      copyBtn.addEventListener("click", async () => {
        const md = fixes
          .map((f) => {
            const sub = f.urls ? "\n" + f.urls.map((u) => `  - ${u}`).join("\n") : "";
            return `- [ ] ${f.text}${sub}`;
          })
          .join("\n");
        try {
          await navigator.clipboard.writeText(md);
          copyBtn.textContent = "Copied!";
          setTimeout(() => { copyBtn.textContent = "Copy Fix Checklist"; }, 2000);
        } catch (_) {
          copyBtn.textContent = "Copy failed";
        }
      });
    }
  }

  function renderMediaMentionsTab(container, mm) {
    const mmSource = "Google News RSS";
    const mmUpdatedAt = mm.collected_at || dashboardData.last_refreshed || "";
    const kpis = [];
    if (hasVal(mm.total_mentions_found)) {
      kpis.push(kpiCard({ label: "Total Mentions Found", value: fmtInt(mm.total_mentions_found), metricKey: "mm_total", sourceLabel: mmSource, updatedAt: mmUpdatedAt }));
    }
    if (hasVal(mm.current_month_mentions)) {
      kpis.push(kpiCard({ label: "Mentions This Month", value: fmtInt(mm.current_month_mentions), metricKey: "mm_month", sourceLabel: mmSource, updatedAt: mmUpdatedAt }));
    }
    if (hasVal(mm.unique_publishers_count)) {
      kpis.push(kpiCard({ label: "Unique Publications (Recent)", value: fmtInt(mm.unique_publishers_count), metricKey: "mm_pubs", sourceLabel: mmSource, updatedAt: mmUpdatedAt }));
    }

    const pubs = Array.isArray(mm.top_publishers) ? mm.top_publishers : [];
    const mentions = Array.isArray(mm.mentions) ? mm.mentions : [];

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.media_mentions}</span>
            <h2>Press &amp; Media Mentions</h2>
          </div>
          <p class="section-subtitle">Public news coverage via Google News RSS (${escHtml(mm.query || "Centre for Wildlife Studies")}).</p>
          ${renderProvenanceLine({ sourceLabel: mmSource, updatedAt: mmUpdatedAt })}
        </div>
      </div>
      ${
        mm.stale
          ? `<div class="stale-banner">Showing last successful Media Mentions snapshot from ${escHtml(fmtDate(mm.collected_at))}.</div>`
          : ""
      }
      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        pubs.length
          ? `<div class="chart-grid">
              <div class="card chart-card">
                <div class="chart-header">
                  <h3>Top Publications Covering CWS</h3>
                  <span class="kpi-badges">${sourceBadge({ sourceLabel: mmSource, updatedAt: mmUpdatedAt })}${infoButton("mm_pubs")}</span>
                </div>
                <div class="chart-canvas-wrap"><canvas id="mm-pubs-chart"></canvas></div>
              </div>
            </div>`
          : ""
      }
      ${
        mentions.length
          ? `<div class="card table-card">
              <div class="chart-header" style="margin-bottom:4px;">
                <h3>Recent News Articles (${mentions.length})</h3>
                <span class="kpi-badges">${sourceBadge({ sourceLabel: mmSource, updatedAt: mmUpdatedAt })}</span>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th>Publication</th>
                      <th>Published</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${mentions
                      .map(
                        (m) => `<tr>
                          <td><a href="${escHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escHtml(m.title)}</a></td>
                          <td>${escHtml(m.publisher || "—")}</td>
                          <td>${escHtml(fmtShortDate(m.published_at) || "—")}</td>
                        </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            </div>`
          : ""
      }
    `;

    if (pubs.length) {
      const pal = paletteColors();
      createChart("mm-pubs-chart", {
        type: "bar",
        data: {
          labels: pubs.map((p) => p.publisher),
          datasets: [{ label: "Articles", data: pubs.map((p) => p.count), backgroundColor: pal.forest, borderRadius: 5 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ticks: { color: pal.text }, grid: { display: false } }, y: { ticks: { color: pal.text, stepSize: 1 }, grid: { color: pal.grid }, beginAtZero: true } },
        },
      });
    }
  }

  function renderPerformanceTab(container, perf) {
    const perfSource = "PageSpeed Insights";
    const perfUpdatedAt = perf.collected_at || dashboardData.last_refreshed || "";
    const gaugeOpts = { sourceLabel: perfSource, updatedAt: perfUpdatedAt };
    const gauges = [
      renderGauge("Mobile Performance", perf.mobile_performance_score, "mobile_performance_score", gaugeOpts),
      renderGauge("Desktop Performance", perf.desktop_performance_score, "desktop_performance_score", gaugeOpts),
      renderGauge("Accessibility", perf.lighthouse_accessibility_score, "lighthouse_accessibility_score", gaugeOpts),
      renderGauge("Best Practices", perf.lighthouse_best_practices_score, "lighthouse_best_practices_score", gaugeOpts),
    ].filter(Boolean);

    const kpis = [];
    const add = (cond, cfg) => {
      if (cond) kpis.push(kpiCard({ sourceLabel: perfSource, updatedAt: perfUpdatedAt, ...cfg }));
    };

    add(hasVal(perf.page_load_time_ms), {
      label: "Page Load / Interactive",
      value: fmtMs(perf.page_load_time_ms),
      metricKey: "page_load_time_ms",
    });
    add(hasVal(perf.fcp_ms), {
      label: "First Contentful Paint (FCP)",
      value: fmtMs(perf.fcp_ms),
      metricKey: "fcp_ms",
    });
    add(hasVal(perf.lcp_ms), {
      label: "Largest Contentful Paint (LCP)",
      value: fmtMs(perf.lcp_ms),
      metricKey: "lcp_ms",
    });
    add(hasVal(perf.cls), {
      label: "Cumulative Layout Shift (CLS)",
      value: fmtNum(perf.cls, 3),
      metricKey: "cls",
    });
    add(hasVal(perf.inp_ms), {
      label: "Interaction to Next Paint (INP)",
      value: fmtMs(perf.inp_ms),
      metricKey: "inp_ms",
    });
    add(hasVal(perf.tbt_ms), {
      label: "Total Blocking Time (TBT)",
      value: fmtMs(perf.tbt_ms),
      metricKey: "tbt_ms",
    });
    add(hasVal(perf.ttfb_ms), {
      label: "TTFB / Server Response",
      value: fmtMs(perf.ttfb_ms),
      metricKey: "ttfb_ms",
    });
    add(hasVal(perf.speed_index_ms), {
      label: "Speed Index",
      value: fmtMs(perf.speed_index_ms),
      metricKey: "speed_index_ms",
    });
    add(hasVal(perf.total_page_size_bytes), {
      label: "Total Page Size",
      value: fmtBytes(perf.total_page_size_bytes),
      metricKey: "total_page_size_bytes",
    });
    add(hasVal(perf.total_http_requests), {
      label: "Total HTTP Requests",
      value: fmtInt(perf.total_http_requests),
      metricKey: "total_http_requests",
    });
    add(hasVal(perf.unused_js_bytes), {
      label: "Unused JavaScript",
      value: fmtBytes(perf.unused_js_bytes),
      metricKey: "unused_js_bytes",
    });
    add(hasVal(perf.unused_css_bytes), {
      label: "Unused CSS",
      value: fmtBytes(perf.unused_css_bytes),
      metricKey: "unused_css_bytes",
    });
    add(hasVal(perf.render_blocking_count), {
      label: "Render-Blocking Resources",
      value: `${fmtInt(perf.render_blocking_count)} file(s)`,
      metricKey: "render_blocking_count",
      subHtml: hasVal(perf.render_blocking_savings_ms)
        ? `Potential savings: ${fmtMs(perf.render_blocking_savings_ms)}`
        : "",
    });
    add(hasVal(perf.resource_compression_score), {
      label: "Resource Compression",
      value: `${Math.round(perf.resource_compression_score)}%`,
      metricKey: "resource_compression_score",
    });
    add(hasVal(perf.browser_caching_score), {
      label: "Browser Caching Efficiency",
      value: `${Math.round(perf.browser_caching_score)}%`,
      metricKey: "browser_caching_score",
    });

    const hasResChart =
      hasVal(perf.js_size_bytes) ||
      hasVal(perf.css_size_bytes) ||
      hasVal(perf.image_size_bytes);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.performance}</span>
            <h2>Website Performance</h2>
          </div>
          <p class="section-subtitle">Google PageSpeed Insights (Lighthouse) metrics for <a href="${escHtml(perf.url || "https://cwsindia.org/")}" target="_blank" rel="noopener noreferrer">${escHtml(perf.url || "https://cwsindia.org/")}</a></p>
          ${renderProvenanceLine({ sourceLabel: perfSource, updatedAt: perfUpdatedAt })}
        </div>
      </div>
      ${
        perf.stale
          ? `<div class="stale-banner">Showing last successful PageSpeed snapshot from ${escHtml(fmtDate(perf.collected_at))}.</div>`
          : ""
      }
      ${gauges.length ? `<div class="gauge-grid">${gauges.join("")}</div>` : ""}
      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        hasResChart
          ? `<div class="chart-grid">
              <div class="card chart-card">
                <div class="chart-header">
                  <h3>Resource Transfer Size Breakdown</h3>
                  <span class="kpi-badges">${sourceBadge({ sourceLabel: perfSource, updatedAt: perfUpdatedAt })}${infoButton("resource_breakdown")}</span>
                </div>
                <div class="chart-canvas-wrap"><canvas id="perf-resource-chart"></canvas></div>
              </div>
            </div>`
          : ""
      }
    `;

    if (hasResChart) {
      const pal = paletteColors();
      const parts = [];
      if (hasVal(perf.js_size_bytes)) parts.push(["JavaScript", perf.js_size_bytes, pal.terracotta]);
      if (hasVal(perf.css_size_bytes)) parts.push(["CSS", perf.css_size_bytes, pal.sand]);
      if (hasVal(perf.image_size_bytes)) parts.push(["Images", perf.image_size_bytes, pal.forest]);
      createChart("perf-resource-chart", {
        type: "doughnut",
        data: {
          labels: parts.map((p) => `${p[0]} (${fmtBytes(p[1])})`),
          datasets: [{ data: parts.map((p) => p[1]), backgroundColor: parts.map((p) => p[2]), borderWidth: 0 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom", labels: { color: pal.text } } },
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // Sample CSV Fixtures (Clearly Labelled Fallback When Exports Aren't Ready)
  // -------------------------------------------------------------------------

  const SAMPLE_CSV_FIXTURES = {
    razorpay: {
      fileName: "sample_razorpay.csv",
      csv: [
        "id,created_at,amount,status,method,fee,tax,email",
        "pay_Sample01,2026-12-01T10:15:00Z,2500,captured,upi,50.00,9.00,donor1@example.org",
        "pay_Sample02,2026-12-03T14:30:00Z,5000,captured,card,100.00,18.00,donor2@example.org",
        "pay_Sample03,2026-12-05T09:05:00Z,1500,failed,upi,0.00,0.00,donor3@example.org",
        "pay_Sample04,2026-12-08T11:20:00Z,3000,captured,netbanking,60.00,10.80,donor4@example.org",
        "pay_Sample05,2026-12-12T16:40:00Z,7500,captured,upi,150.00,27.00,donor1@example.org",
      ].join("\n"),
    },
    flodesk_campaigns: {
      fileName: "sample_flodesk_campaigns.csv",
      csv: [
        "name,sent_at,recipients,opens,open_rate,clicks,click_rate,unsubscribe_rate",
        "December Wildlife Dispatch,2026-12-04,4200,1848,44.0,336,8.0,0.2",
        "Wild Shaale Year-End Note,2026-12-11,4350,2001,46.0,392,9.0,0.15",
      ].join("\n"),
    },
    flodesk_subscribers: {
      fileName: "sample_flodesk_subscribers.csv",
      csv: [
        "status,segments,created_at",
        "active,Conservation Dispatch,2026-10-12",
        "active,Wild Shaale;Donors,2026-11-05",
        "active,Conservation Dispatch,2026-11-18",
        "active,Donors,2026-12-02",
        "unsubscribed,Conservation Dispatch,2026-12-09",
      ].join("\n"),
    },
    gsc_dates: {
      fileName: "sample_gsc_dates.csv",
      csv: [
        "Date,Clicks,Impressions,CTR,Position",
        "2026-12-01,142,4100,3.46%,14.2",
        "2026-12-08,168,4650,3.61%,13.6",
        "2026-12-15,195,5200,3.75%,12.8",
      ].join("\n"),
    },
    gsc_queries: {
      fileName: "sample_gsc_queries.csv",
      csv: [
        "Top queries,Clicks,Impressions,CTR,Position",
        "centre for wildlife studies,210,1800,11.67%,1.4",
        "wild shaale programme,95,1200,7.92%,3.8",
        "wildlife conservation internship india,74,2100,3.52%,6.5",
      ].join("\n"),
    },
    gsc_devices: {
      fileName: "sample_gsc_devices.csv",
      csv: [
        "Device,Clicks,Impressions,CTR,Position",
        "Mobile,310,8900,3.48%,13.9",
        "Desktop,180,4700,3.83%,12.4",
        "Tablet,15,350,4.29%,14.1",
      ].join("\n"),
    },
    ga4_channels: {
      fileName: "sample_ga4_channels.csv",
      csv: [
        "Session default channel group,Active users,Sessions,Engaged sessions,Engagement rate,Views,Key events",
        "Organic Search,1850,2310,1524,66.0%,4120,42",
        "Direct,720,890,516,58.0%,1480,18",
        "Organic Social,490,610,360,59.0%,980,14",
      ].join("\n"),
    },
    ga4_dates: {
      fileName: "sample_ga4_dates.csv",
      csv: [
        "Date,Active users,Sessions,Engaged sessions,Engagement rate,Views,Key events",
        "20261201,980,1210,774,64.0%,2140,22",
        "20261208,1040,1290,826,64.0%,2290,25",
        "20261215,1040,1310,800,61.1%,2150,27",
      ].join("\n"),
    },
    ga4_pages: {
      fileName: "sample_ga4_pages.csv",
      csv: [
        "Page path and screen class,Views,Active users,Engagement rate",
        "/,2450,1620,63.2%",
        "/wild-shaale/,1120,780,71.4%",
        "/support-us/,690,480,68.5%",
      ].join("\n"),
    },
  };

  function loadSampleForSource(key) {
    const nowIso = new Date().toISOString();
    if (key === "razorpay") {
      const { rows } = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.razorpay.csv);
      saveStoredCsv(LS_RAZORPAY, {
        fileName: SAMPLE_CSV_FIXTURES.razorpay.fileName,
        rowCount: rows.length,
        summaryRupees: analyzeRazorpayRows(rows, false),
        summaryPaise: analyzeRazorpayRows(rows, true),
        inPaise: false,
        isSample: true,
        uploadedAt: nowIso,
      });
    } else if (key === "flodesk") {
      const camp = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.flodesk_campaigns.csv);
      const sub = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.flodesk_subscribers.csv);
      saveStoredCsv(LS_FD_CAMPAIGNS, {
        fileName: SAMPLE_CSV_FIXTURES.flodesk_campaigns.fileName,
        summary: analyzeFlodeskCampaigns(camp.rows),
        isSample: true,
        uploadedAt: nowIso,
      });
      saveStoredCsv(LS_FD_SUBSCRIBERS, {
        fileName: SAMPLE_CSV_FIXTURES.flodesk_subscribers.fileName,
        summary: analyzeFlodeskSubscribers(sub.rows),
        isSample: true,
        uploadedAt: nowIso,
      });
    } else if (key === "gsc") {
      const dates = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.gsc_dates.csv);
      const queries = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.gsc_queries.csv);
      const devices = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.gsc_devices.csv);
      saveStoredCsv(LS_GSC, {
        dates: { fileName: SAMPLE_CSV_FIXTURES.gsc_dates.fileName, rows: dates.rows, isSample: true, uploadedAt: nowIso },
        queries: { fileName: SAMPLE_CSV_FIXTURES.gsc_queries.fileName, rows: queries.rows, isSample: true, uploadedAt: nowIso },
        devices: { fileName: SAMPLE_CSV_FIXTURES.gsc_devices.fileName, rows: devices.rows, isSample: true, uploadedAt: nowIso },
      });
    } else if (key === "ga4") {
      const dimMap = {
        channels: ["session_default_channel_group"],
        dates: ["date"],
        pages: ["page_path_and_screen_class"],
      };
      const ch = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.ga4_channels.csv);
      const dt = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.ga4_dates.csv);
      const pg = parseCsvWithMeta(SAMPLE_CSV_FIXTURES.ga4_pages.csv);
      saveStoredCsv(LS_GA4, {
        channels: { fileName: SAMPLE_CSV_FIXTURES.ga4_channels.fileName, summary: summarizeGa4Rows(ch.rows, dimMap.channels), isSample: true, uploadedAt: nowIso },
        dates: { fileName: SAMPLE_CSV_FIXTURES.ga4_dates.fileName, summary: summarizeGa4Rows(dt.rows, dimMap.dates), isSample: true, uploadedAt: nowIso },
        pages: { fileName: SAMPLE_CSV_FIXTURES.ga4_pages.fileName, summary: summarizeGa4Rows(pg.rows, dimMap.pages), isSample: true, uploadedAt: nowIso },
      });
    }
    delete csvUploadWarning[key];
  }

  function hasAnySampleLoaded() {
    return (
      Boolean(loadStoredCsv(LS_RAZORPAY)?.isSample) ||
      Boolean(loadStoredCsv(LS_FD_CAMPAIGNS)?.isSample) ||
      Boolean(loadStoredCsv(LS_FD_SUBSCRIBERS)?.isSample) ||
      isStoreSample(loadStoredCsv(LS_GSC)) ||
      isStoreSample(loadStoredCsv(LS_GA4))
    );
  }

  function clearAllSampleData() {
    if (loadStoredCsv(LS_RAZORPAY)?.isSample) saveStoredCsv(LS_RAZORPAY, null);
    if (loadStoredCsv(LS_FD_CAMPAIGNS)?.isSample) saveStoredCsv(LS_FD_CAMPAIGNS, null);
    if (loadStoredCsv(LS_FD_SUBSCRIBERS)?.isSample) saveStoredCsv(LS_FD_SUBSCRIBERS, null);
    if (isStoreSample(loadStoredCsv(LS_GSC))) saveStoredCsv(LS_GSC, null);
    if (isStoreSample(loadStoredCsv(LS_GA4))) saveStoredCsv(LS_GA4, null);
  }

  function buildConnectedSourcesHtml() {
    const sources = (dashboardData && dashboardData.sources) || {};
    const cards = [];

    // Automatic web/news/reviews sources
    if (sources.seo) {
      const s = sources.seo;
      const metrics = [];
      if (hasVal(s.lighthouse_seo_score)) metrics.push([`${Math.round(s.lighthouse_seo_score)} / 100`, "Lighthouse SEO"]);
      if (hasVal(s.sitemap_url_count)) metrics.push([fmtInt(s.sitemap_url_count), "Sitemap URLs"]);
      if (hasVal(s.broken_link_count)) metrics.push([fmtInt(s.broken_link_count), "Broken Links"]);
      cards.push({
        tab: "seo",
        icon: SECTION_ICONS.seo,
        title: "Website SEO",
        sourceLabel: "Website SEO",
        isManual: false,
        isSample: false,
        updatedAt: s.collected_at || dashboardData.last_refreshed,
        metrics,
      });
    }
    if (sources.performance) {
      const p = sources.performance;
      const metrics = [];
      if (hasVal(p.mobile_performance_score)) metrics.push([`${Math.round(p.mobile_performance_score)} / 100`, "Mobile"]);
      if (hasVal(p.desktop_performance_score)) metrics.push([`${Math.round(p.desktop_performance_score)} / 100`, "Desktop"]);
      if (hasVal(p.lcp_ms)) metrics.push([fmtMs(p.lcp_ms), "LCP"]);
      cards.push({
        tab: "performance",
        icon: SECTION_ICONS.performance,
        title: "Website Performance",
        sourceLabel: "PageSpeed Insights",
        isManual: false,
        isSample: false,
        updatedAt: p.collected_at || dashboardData.last_refreshed,
        metrics,
      });
    }
    if (sources.media_mentions) {
      const m = sources.media_mentions;
      const metrics = [];
      if (hasVal(m.total_mentions_found)) metrics.push([fmtInt(m.total_mentions_found), "Mentions"]);
      if (hasVal(m.unique_publishers_count)) metrics.push([fmtInt(m.unique_publishers_count), "Publications"]);
      cards.push({
        tab: "media_mentions",
        icon: SECTION_ICONS.media_mentions,
        title: "Press & Media Mentions",
        sourceLabel: "Google News RSS",
        isManual: false,
        isSample: false,
        updatedAt: m.collected_at || dashboardData.last_refreshed,
        metrics,
      });
    }
    if (!sources.google_reviews) {
      cards.push({
        tab: null,
        icon: SECTION_ICONS.google_reviews,
        title: "Google Reviews",
        sourceLabel: "Google Places",
        isManual: false,
        isSample: false,
        updatedAt: "",
        emptyNote: "Not connected yet — requires PLACES_API_KEY and PLACE_ID (omitted rather than showing placeholder zeros).",
      });
    }

    // Manual / Sample CSV sources
    const ga4Store = loadStoredCsv(LS_GA4);
    const ga4 = analyzeGa4Store(ga4Store);
    const ga4Sample = isStoreSample(ga4Store);
    cards.push({
      tab: "ga4",
      sampleKey: "ga4",
      icon: SECTION_ICONS.ga4,
      title: "Google Analytics (GA4)",
      sourceLabel: "GA4 CSV",
      isManual: true,
      isSample: ga4Sample,
      updatedAt: latestUploadedAt(ga4Store),
      metrics: ga4 && ga4.headline
        ? [
            hasVal(ga4.headline.total_users) ? [fmtInt(ga4.headline.total_users), "Users"] : null,
            hasVal(ga4.headline.total_sessions) ? [fmtInt(ga4.headline.total_sessions), "Sessions"] : null,
            hasVal(ga4.headline.engagement_rate) ? [`${fmtNum(ga4.headline.engagement_rate, 1)}%`, "Engaged"] : null,
          ].filter(Boolean)
        : null,
      emptyNote: "No GA4 CSV uploaded yet. Upload a GA4 export or load clearly labelled sample data.",
    });

    const gscStore = loadStoredCsv(LS_GSC);
    const gsc = analyzeGscStore(gscStore);
    const gscSample = isStoreSample(gscStore);
    cards.push({
      tab: "gsc",
      sampleKey: "gsc",
      icon: SECTION_ICONS.gsc,
      title: "Google Search Console",
      sourceLabel: "Search Console CSV",
      isManual: true,
      isSample: gscSample,
      updatedAt: latestUploadedAt(gscStore),
      metrics: gsc && gsc.headline
        ? [
            hasVal(gsc.headline.total_clicks) ? [fmtInt(gsc.headline.total_clicks), "Clicks"] : null,
            hasVal(gsc.headline.total_impressions) ? [fmtInt(gsc.headline.total_impressions), "Impressions"] : null,
            hasVal(gsc.headline.avg_position) ? [fmtNum(gsc.headline.avg_position, 1), "Avg Position"] : null,
          ].filter(Boolean)
        : null,
      emptyNote: "No Search Console CSV uploaded yet. Upload an export or load clearly labelled sample data.",
    });

    const rpStored = loadStoredCsv(LS_RAZORPAY);
    const rpSum = rpStored ? (rpStored.inPaise ? rpStored.summaryPaise : rpStored.summaryRupees) : null;
    const rpSample = Boolean(rpStored && rpStored.isSample);
    cards.push({
      tab: "razorpay",
      sampleKey: "razorpay",
      icon: SECTION_ICONS.razorpay,
      title: "Razorpay Donations",
      sourceLabel: "Razorpay CSV",
      isManual: true,
      isSample: rpSample,
      updatedAt: (rpStored && rpStored.uploadedAt) || "",
      metrics: rpSum
        ? [
            hasVal(rpSum.gross_amount) ? [fmtInr(rpSum.gross_amount), "Gross"] : null,
            hasVal(rpSum.net_amount) ? [fmtInr(rpSum.net_amount), "Net"] : null,
            hasVal(rpSum.success_count) ? [fmtInt(rpSum.success_count), "Payments"] : null,
          ].filter(Boolean)
        : null,
      emptyNote: "No Razorpay CSV uploaded yet. Upload a Payments export or load clearly labelled sample data.",
    });

    const fdCamp = loadStoredCsv(LS_FD_CAMPAIGNS);
    const fdSub = loadStoredCsv(LS_FD_SUBSCRIBERS);
    const fdCampSum = fdCamp ? fdCamp.summary : null;
    const fdSubSum = fdSub ? fdSub.summary : null;
    const fdSample = Boolean((fdCamp && fdCamp.isSample) || (fdSub && fdSub.isSample));
    const fdUpdated = [(fdCamp && fdCamp.uploadedAt) || "", (fdSub && fdSub.uploadedAt) || ""].filter(Boolean).sort().pop() || "";
    cards.push({
      tab: "flodesk",
      sampleKey: "flodesk",
      icon: SECTION_ICONS.flodesk,
      title: "Flodesk Email & Audience",
      sourceLabel: "Flodesk CSV",
      isManual: true,
      isSample: fdSample,
      updatedAt: fdUpdated,
      metrics: fdCampSum || fdSubSum
        ? [
            fdCampSum && hasVal(fdCampSum.campaigns_count) ? [fmtInt(fdCampSum.campaigns_count), "Campaigns"] : null,
            fdCampSum && hasVal(fdCampSum.avg_open_rate) ? [`${fmtNum(fdCampSum.avg_open_rate, 1)}%`, "Avg Open"] : null,
            fdSubSum && hasVal(fdSubSum.total_subscribers) ? [fmtInt(fdSubSum.total_subscribers), "Subscribers"] : null,
          ].filter(Boolean)
        : null,
      emptyNote: "No Flodesk CSV uploaded yet. Upload Campaigns/Subscribers exports or load clearly labelled sample data.",
    });

    const anyMissingManual = [ga4, gsc, rpSum, fdCampSum || fdSubSum].some((x) => !x);
    const anySample = hasAnySampleLoaded();

    return `
      <section class="connected-section">
        <div class="connected-section-head">
          <div>
            <h3>All Connected Platform Outputs (Automatic, Manual &amp; Sample)</h3>
            <p class="connected-section-sub">Combines automated public collection with in-browser manual CSV imports; missing inputs stay unpopulated or clearly marked as Sample.</p>
          </div>
          <div class="connected-actions">
            ${anyMissingManual ? `<button type="button" class="btn btn-secondary btn-sm" id="overall-load-all-samples">Load All Missing Samples</button>` : ""}
            ${anySample ? `<button type="button" class="btn btn-ghost btn-sm" id="overall-clear-all-samples">Clear Sample Previews</button>` : ""}
          </div>
        </div>
        <div class="connected-grid">
          ${cards
            .map(
              (c) => `
            <div class="card connected-card">
              <div class="connected-card-top">
                <span class="connected-card-title"><span class="tab-icon" aria-hidden="true">${c.icon || ""}</span>${escHtml(c.title)}</span>
                ${sourceBadge({ sourceLabel: c.sourceLabel, isManual: c.isManual, isSample: c.isSample, updatedAt: c.updatedAt })}
              </div>
              ${
                c.metrics && c.metrics.length
                  ? `<div class="connected-metrics">${c.metrics.map(([val, lbl]) => `<div class="connected-metric-item"><strong>${escHtml(val)}</strong><span>${escHtml(lbl)}</span></div>`).join("")}</div>`
                  : `<p class="connected-empty-note">${escHtml(c.emptyNote || "Not connected yet.")}</p>`
              }
              <div>
                ${updatedLine(c.updatedAt, c.isManual, c.isSample)}
                <div class="connected-actions" style="margin-top:6px;">
                  ${c.tab ? `<button type="button" class="btn btn-secondary btn-sm connected-open-tab" data-open-tab="${escHtml(c.tab)}">${c.metrics ? "Open Tab" : "Upload CSV"}</button>` : ""}
                  ${c.sampleKey && !c.metrics ? `<button type="button" class="btn btn-ghost btn-sm connected-load-sample" data-sample-key="${escHtml(c.sampleKey)}">Load Sample Data</button>` : ""}
                </div>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </section>
    `;
  }

  function bindConnectedSourcesEvents(container) {
    container.querySelectorAll(".connected-open-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-open-tab");
        if (target) selectTab(target);
      });
    });
    container.querySelectorAll(".connected-load-sample").forEach((btn) => {
      btn.addEventListener("click", () => {
        loadSampleForSource(btn.getAttribute("data-sample-key"));
        renderActiveTab();
      });
    });
    const loadAllBtn = document.getElementById("overall-load-all-samples");
    if (loadAllBtn) {
      loadAllBtn.addEventListener("click", () => {
        if (!analyzeGa4Store(loadStoredCsv(LS_GA4))) loadSampleForSource("ga4");
        if (!analyzeGscStore(loadStoredCsv(LS_GSC))) loadSampleForSource("gsc");
        if (!loadStoredCsv(LS_RAZORPAY)) loadSampleForSource("razorpay");
        if (!loadStoredCsv(LS_FD_CAMPAIGNS) && !loadStoredCsv(LS_FD_SUBSCRIBERS)) loadSampleForSource("flodesk");
        renderActiveTab();
      });
    }
    const clearAllBtn = document.getElementById("overall-clear-all-samples");
    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", () => {
        clearAllSampleData();
        renderActiveTab();
      });
    }
  }

  // -------------------------------------------------------------------------
  // Manual CSV Uploads: GA4, GSC, Razorpay & Flodesk (100% browser-only, NO PII stored)
  // -------------------------------------------------------------------------

  const LS_RAZORPAY = "cws_razorpay_csv_v2";
  const LS_FD_CAMPAIGNS = "cws_flodesk_campaigns_v2";
  const LS_FD_SUBSCRIBERS = "cws_flodesk_subscribers_v2";
  const LS_GSC = "cws_gsc_csv_v2";
  const LS_GA4 = "cws_ga4_csv_v1";
  const csvUploadWarning = {};

  function parseCsvWithMeta(text) {
    // Strip BOM and leading GA4 '#' comment/metadata lines before the CSV header row
    const rawLines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
    const filteredLines = [];
    let started = false;
    for (const line of rawLines) {
      if (!started && (line.trim() === "" || line.trim().startsWith("#"))) {
        continue;
      }
      started = true;
      filteredLines.push(line);
    }
    const clean = filteredLines.join("\n");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && clean[i + 1] === "\n") i++;
        row.push(field.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
    if (field !== "" || row.length > 0) {
      row.push(field.trim());
      if (row.some((c) => c !== "")) rows.push(row);
    }
    if (rows.length === 0) return { headers: [], rows: [] };
    const headers = rows[0].map((h) =>
      h.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")
    );
    if (rows.length < 2) {
      return { headers: headers.filter(Boolean), rows: [] };
    }
    const parsed = rows.slice(1).map((vals) => {
      const obj = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = vals[idx] ?? "";
      });
      return obj;
    });
    return { headers: headers.filter(Boolean), rows: parsed };
  }

  function csvFailureReason(headers, rowCount, sourceLabel, mismatchMsg) {
    if (!headers || headers.length === 0) {
      return "No readable CSV header row found (file is empty or invalid).";
    }
    if (rowCount === 0) {
      return `File contains headers only and 0 data rows — check your ${sourceLabel} export.`;
    }
    return mismatchMsg;
  }

  function renderSchemaWarning(tabKey) {
    const w = csvUploadWarning[tabKey];
    if (!w) return "";
    return `
      <div class="schema-warn-card" role="alert">
        <strong>Column Mismatch / Schema Change Detected (${escHtml(w.fileName)}):</strong>
        ${escHtml(w.reason)}
        ${w.foundHeaders.length ? `<div style="margin-top:4px;">Found headers: <code>${escHtml(w.foundHeaders.join(", "))}</code></div>` : ""}
        <div style="margin-top:4px;">Expected one of: <code>${escHtml(w.expected.join(", "))}</code>. See <code>HANDOVER.md</code> for how to add a column alias.</div>
      </div>
    `;
  }

  function pickCol(row, aliases) {
    for (const key of aliases) {
      if (row[key] !== undefined && row[key] !== "") return row[key];
    }
    return null;
  }

  function parseNumVal(raw) {
    if (raw === null || raw === undefined || raw === "") return null;
    const cleaned = String(raw).replace(/[₹$,%\s,]/g, "");
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }

  function parseCsvDateBucket(raw) {
    if (!raw) return null;
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
    const m = String(raw).match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    return null;
  }

  function fmtInr(amount) {
    return `₹${Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  }

  function analyzeRazorpayRows(rows, inPaise = false) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const scale = inPaise ? 0.01 : 1;
    let hasAmount = false;
    let hasStatus = false;
    let hasFee = false;
    let hasTax = false;
    let hasMethod = false;
    let hasDonor = false;

    let gross = 0;
    let totalFee = 0;
    let totalTax = 0;
    let successCount = 0;
    let failedOrRefunded = 0;
    // Count unique donors in-memory only; never store or display donor PII
    const donors = new Set();
    const methods = {};
    const byDate = {};
    const sanitizedRows = [];

    for (const r of rows) {
      const amtRaw = parseNumVal(pickCol(r, ["amount", "amount_inr", "payment_amount", "total_amount"]));
      const statusRaw = pickCol(r, ["status", "payment_status"]);
      const methodRaw = pickCol(r, ["method", "payment_method"]);
      const dateRaw = pickCol(r, ["created_at", "payment_date", "date", "captured_at"]);
      const feeRaw = parseNumVal(pickCol(r, ["fee", "fees", "gateway_fee"]));
      const taxRaw = parseNumVal(pickCol(r, ["tax", "gst"]));
      const donorRaw = pickCol(r, ["email", "customer_email", "contact", "phone"]);
      const idRaw = pickCol(r, ["id", "payment_id", "transaction_id", "order_id"]);

      if (amtRaw !== null) hasAmount = true;
      if (statusRaw !== null) hasStatus = true;
      if (feeRaw !== null) hasFee = true;
      if (taxRaw !== null) hasTax = true;
      if (methodRaw !== null) hasMethod = true;
      if (donorRaw !== null) hasDonor = true;

      const statusNorm = (statusRaw || "").toLowerCase();
      const isFail = ["failed", "refunded", "cancelled", "expired"].some((s) => statusNorm.includes(s));
      const isSuccess = !statusRaw || ["captured", "authorized", "paid", "success", "settled"].some((s) => statusNorm.includes(s));

      const amt = amtRaw !== null ? amtRaw * scale : null;
      const fee = feeRaw !== null ? feeRaw * scale : 0;
      const tax = taxRaw !== null ? taxRaw * scale : 0;

      if (isFail) {
        failedOrRefunded++;
      } else if (isSuccess) {
        successCount++;
        if (amt !== null) {
          gross += amt;
          const bucket = parseCsvDateBucket(dateRaw);
          if (bucket) byDate[bucket] = (byDate[bucket] || 0) + amt;
        }
        if (hasFee) totalFee += fee;
        if (hasTax) totalTax += tax;
        if (donorRaw) donors.add(donorRaw.toLowerCase());
        if (methodRaw) {
          const mKey = methodRaw.toUpperCase();
          methods[mKey] = (methods[mKey] || 0) + 1;
        }
      }

      // Strictly exclude all donor PII (email, contact, name, notes) from stored/rendered rows
      sanitizedRows.push({
        id: idRaw,
        date: dateRaw,
        method: methodRaw,
        status: statusRaw,
        amount: amt,
      });
    }

    if (!hasAmount && !hasStatus && !hasMethod) return null;

    const totalAttempts = successCount + failedOrRefunded;
    const summary = {
      row_count: rows.length,
      success_count: successCount,
    };
    if (hasAmount) {
      summary.gross_amount = gross;
      if (successCount > 0) summary.avg_donation = gross / successCount;
    }
    if (hasAmount && (hasFee || hasTax)) {
      summary.fees_tax = totalFee + totalTax;
      summary.net_amount = gross - (totalFee + totalTax);
    }
    if (hasStatus && totalAttempts > 0) {
      summary.success_rate = (successCount / totalAttempts) * 100;
      summary.failed_refunded = failedOrRefunded;
    }
    if (hasDonor) summary.unique_donors = donors.size;
    if (hasMethod && Object.keys(methods).length > 0) summary.methods = methods;
    if (Object.keys(byDate).length > 0) {
      summary.date_series = Object.entries(byDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, amount]) => ({ date, amount }));
    }
    summary.recent_rows = sanitizedRows.slice(0, 25);
    return summary;
  }

  function analyzeFlodeskCampaigns(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    let totalSent = 0;
    let hasSent = false;
    let totalOpens = 0;
    let hasOpens = false;
    let totalClicks = 0;
    let hasClicks = false;
    const openRates = [];
    const clickRates = [];
    const unsubRates = [];
    const campaigns = [];

    for (const r of rows) {
      const name = pickCol(r, ["name", "campaign", "campaign_name", "subject", "email_name"]) || `Campaign ${campaigns.length + 1}`;
      const date = pickCol(r, ["sent_at", "sent_date", "date", "created_at"]);
      const sent = parseNumVal(pickCol(r, ["recipients", "sent", "delivered", "total_sent", "emails_sent"]));
      const opens = parseNumVal(pickCol(r, ["unique_opens", "opens", "opened"]));
      const clicks = parseNumVal(pickCol(r, ["unique_clicks", "clicks", "clicked"]));
      let openRate = parseNumVal(pickCol(r, ["open_rate", "open_pct"]));
      let clickRate = parseNumVal(pickCol(r, ["click_rate", "click_pct"]));
      const unsubRate = parseNumVal(pickCol(r, ["unsubscribe_rate", "unsub_rate"]));

      if (sent !== null) {
        hasSent = true;
        totalSent += sent;
      }
      if (opens !== null) {
        hasOpens = true;
        totalOpens += opens;
        if (openRate === null && sent && sent > 0) openRate = (opens / sent) * 100;
      }
      if (clicks !== null) {
        hasClicks = true;
        totalClicks += clicks;
        if (clickRate === null && sent && sent > 0) clickRate = (clicks / sent) * 100;
      }
      if (openRate !== null) openRates.push(openRate);
      if (clickRate !== null) clickRates.push(clickRate);
      if (unsubRate !== null) unsubRates.push(unsubRate);

      campaigns.push({ name, date, sent, opens, clicks, open_rate: openRate, click_rate: clickRate, unsub_rate: unsubRate });
    }

    const res = { campaigns_count: campaigns.length, campaigns: campaigns.slice(0, 25) };
    if (hasSent) res.total_sent = totalSent;
    if (openRates.length) res.avg_open_rate = openRates.reduce((a, b) => a + b, 0) / openRates.length;
    if (clickRates.length) res.avg_click_rate = clickRates.reduce((a, b) => a + b, 0) / clickRates.length;
    if (hasOpens && hasClicks && totalOpens > 0) res.ctor = (totalClicks / totalOpens) * 100;
    if (unsubRates.length) res.avg_unsub_rate = unsubRates.reduce((a, b) => a + b, 0) / unsubRates.length;
    return res;
  }

  function analyzeFlodeskSubscribers(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    let hasStatus = false;
    let active = 0;
    let inactive = 0;
    const segments = {};
    const byMonth = {};

    for (const r of rows) {
      const status = (pickCol(r, ["status", "subscriber_status"]) || "").toLowerCase();
      if (status) {
        hasStatus = true;
        if (status.includes("unsub") || status.includes("bounce") || status.includes("inact")) {
          inactive++;
        } else {
          active++;
        }
      }
      const segRaw = pickCol(r, ["segments", "segment", "tags"]);
      if (segRaw) {
        segRaw.split(/[;|,]/).map((s) => s.trim()).filter(Boolean).forEach((s) => {
          segments[s] = (segments[s] || 0) + 1;
        });
      }
      const dateRaw = pickCol(r, ["created_at", "opted_in_at", "date", "added_at", "subscribed_at"]);
      const bucket = parseCsvDateBucket(dateRaw);
      if (bucket) {
        const ym = bucket.slice(0, 7);
        byMonth[ym] = (byMonth[ym] || 0) + 1;
      }
    }

    const res = { total_subscribers: rows.length };
    if (hasStatus) {
      res.active_subscribers = active;
      res.inactive_subscribers = inactive;
    }
    if (Object.keys(segments).length > 0) res.segments = segments;
    if (Object.keys(byMonth).length > 0) {
      res.growth_series = Object.entries(byMonth)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, count]) => ({ month, count }));
    }
    return res;
  }

  function loadStoredCsv(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveStoredCsv(key, data) {
    try {
      if (data === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(data));
    } catch (_) {}
  }

  function bindUploadZone(zoneEl, inputEl, onParsed) {
    inputEl.addEventListener("change", () => {
      const file = inputEl.files && inputEl.files[0];
      if (!file) return;
      inputEl.value = "";
      file.text().then((txt) => onParsed(parseCsvWithMeta(txt), file.name));
    });
    zoneEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      zoneEl.classList.add("drag-over");
    });
    zoneEl.addEventListener("dragleave", () => zoneEl.classList.remove("drag-over"));
    zoneEl.addEventListener("drop", (e) => {
      e.preventDefault();
      zoneEl.classList.remove("drag-over");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      file.text().then((txt) => onParsed(parseCsvWithMeta(txt), file.name));
    });
  }

  function renderRazorpayTab(container) {
    const stored = loadStoredCsv(LS_RAZORPAY);
    const inPaise = stored ? Boolean(stored.inPaise) : false;
    const summary = stored ? (inPaise ? stored.summaryPaise : stored.summaryRupees) : null;
    const rpSource = "Razorpay CSV";
    const rpSample = Boolean(stored && stored.isSample);
    const rpUpdatedAt = (stored && stored.uploadedAt) || "";

    const kpis = [];
    if (summary) {
      if (hasVal(summary.gross_amount)) kpis.push(kpiCard({ label: "Gross Donations", value: fmtInr(summary.gross_amount), metricKey: "rp_gross_amount", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.net_amount)) kpis.push(kpiCard({ label: "Net Settled Amount", value: fmtInr(summary.net_amount), metricKey: "rp_net_amount", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.success_count)) kpis.push(kpiCard({ label: "Successful Payments", value: fmtInt(summary.success_count), metricKey: "rp_success_count", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.avg_donation)) kpis.push(kpiCard({ label: "Average Donation", value: fmtInr(summary.avg_donation), metricKey: "rp_avg_donation", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.success_rate)) kpis.push(kpiCard({ label: "Payment Success Rate", value: `${fmtNum(summary.success_rate, 1)}%`, metricKey: "rp_success_rate", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.failed_refunded)) kpis.push(kpiCard({ label: "Failed / Refunded", value: fmtInt(summary.failed_refunded), metricKey: "rp_failed_refunded", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.fees_tax)) kpis.push(kpiCard({ label: "Total Fees & Tax", value: fmtInr(summary.fees_tax), metricKey: "rp_fees_tax", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
      if (hasVal(summary.unique_donors)) kpis.push(kpiCard({ label: "Unique Donors", value: fmtInt(summary.unique_donors), metricKey: "rp_unique_donors", isManual: true, isSample: rpSample, sourceLabel: rpSource, updatedAt: rpUpdatedAt }));
    }

    const hasDateChart = summary && Array.isArray(summary.date_series) && summary.date_series.length > 0;
    const hasMethodChart = summary && summary.methods && Object.keys(summary.methods).length > 0;

    let tableHtml = "";
    if (summary && summary.recent_rows && summary.recent_rows.length > 0) {
      const rows = summary.recent_rows;
      const showDate = rows.some((r) => hasVal(r.date));
      const showMethod = rows.some((r) => hasVal(r.method));
      const showStatus = rows.some((r) => hasVal(r.status));
      const showAmt = rows.some((r) => hasVal(r.amount));

      tableHtml = `
        <div class="card table-card">
          <div class="chart-header" style="margin-bottom:4px;">
            <h3>Payments Summary (${Math.min(rows.length, 25)} of ${fmtInt(summary.row_count)} rows)</h3>
            ${sourceBadge({ sourceLabel: rpSource, isManual: true, isSample: rpSample, updatedAt: rpUpdatedAt })}
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Payment ID</th>
                  ${showDate ? `<th>Date</th>` : ""}
                  ${showMethod ? `<th>Method</th>` : ""}
                  ${showStatus ? `<th>Status</th>` : ""}
                  ${showAmt ? `<th>Amount</th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (r) => `<tr>
                      <td>${escHtml(r.id || "—")}</td>
                      ${showDate ? `<td>${escHtml(r.date || "—")}</td>` : ""}
                      ${showMethod ? `<td>${escHtml(r.method || "—")}</td>` : ""}
                      ${showStatus ? `<td>${escHtml(r.status || "—")}</td>` : ""}
                      ${showAmt ? `<td><strong>${hasVal(r.amount) ? fmtInr(r.amount) : "—"}</strong></td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.razorpay}</span>
            <h2>Razorpay Donations &amp; Payments</h2>
            ${sourceBadge({ sourceLabel: rpSource, isManual: true, isSample: rpSample, updatedAt: rpUpdatedAt })}
          </div>
          <p class="section-subtitle">Manual CSV export upload (processed in-browser; never auto-refreshed).</p>
          ${renderProvenanceLine({ sourceLabel: rpSource, isManual: true, isSample: rpSample, updatedAt: rpUpdatedAt })}
        </div>
      </div>

      ${rpSample ? renderSampleBanner("Razorpay") : ""}
      <div class="privacy-banner">
        <strong>Privacy Guard:</strong> Donor names, email addresses, phone numbers, and personal notes are stripped immediately on upload and are never stored, charted, or displayed.
      </div>
      ${renderSchemaWarning("razorpay")}

      <div class="upload-zone" id="rp-upload-zone">
        <h3>${stored ? `Loaded: ${escHtml(stored.fileName)} (${fmtInt(stored.rowCount)} rows)` : "Upload Razorpay Payments CSV"}</h3>
        <p>${rpUpdatedAt ? `${rpSample ? "Sample loaded" : "Last uploaded"}: <strong>${escHtml(fmtDate(rpUpdatedAt))}</strong> · ` : ""}Drag &amp; drop your Razorpay Transactions/Payments <code>.csv</code> export here, or select a file. Supports columns like <code>amount</code>, <code>status</code>, <code>method</code>, <code>created_at</code>, <code>fee</code>, <code>tax</code>.</p>
        <div class="upload-actions">
          <label class="btn btn-primary" for="rp-csv-input">Choose CSV File</label>
          <input type="file" id="rp-csv-input" accept=".csv,text/csv" hidden />
          ${!stored ? `<button type="button" class="btn btn-secondary" id="rp-sample-btn">Load Sample Data</button>` : ""}
          ${
            stored
              ? `<button type="button" class="btn btn-secondary" id="rp-unit-toggle">${inPaise ? "Mode: Paise (÷100)" : "Mode: Rupees (₹)"}</button>
                 <button type="button" class="btn btn-ghost" id="rp-clear-btn">${rpSample ? "Clear Sample Data" : "Clear Uploaded CSV"}</button>`
              : ""
          }
        </div>
      </div>

      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        hasDateChart || hasMethodChart
          ? `<div class="chart-grid">
              ${
                hasDateChart
                  ? `<div class="card chart-card"><div class="chart-header"><h3>Donations Over Time</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: rpSource, isManual: true, isSample: rpSample, updatedAt: rpUpdatedAt })}${infoButton("rp_trend")}</span></div><div class="chart-canvas-wrap"><canvas id="rp-trend-chart"></canvas></div></div>`
                  : ""
              }
              ${
                hasMethodChart
                  ? `<div class="card chart-card"><div class="chart-header"><h3>Payment Method Mix</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: rpSource, isManual: true, isSample: rpSample, updatedAt: rpUpdatedAt })}${infoButton("rp_methods")}</span></div><div class="chart-canvas-wrap"><canvas id="rp-method-chart"></canvas></div></div>`
                  : ""
              }
            </div>`
          : ""
      }
      ${tableHtml}
    `;

    bindUploadZone(
      document.getElementById("rp-upload-zone"),
      document.getElementById("rp-csv-input"),
      ({ headers, rows }, fileName) => {
        const summaryRupees = analyzeRazorpayRows(rows, false);
        const summaryPaise = analyzeRazorpayRows(rows, true);
        if (!summaryRupees) {
          csvUploadWarning.razorpay = {
            fileName,
            reason: csvFailureReason(headers, rows.length, "Razorpay date range", "No expected Razorpay payment columns matched."),
            foundHeaders: headers,
            expected: ["amount", "status", "method", "created_at", "fee", "tax"],
          };
          renderActiveTab();
          return;
        }
        delete csvUploadWarning.razorpay;
        saveStoredCsv(LS_RAZORPAY, {
          fileName,
          rowCount: rows.length,
          summaryRupees,
          summaryPaise,
          inPaise: false,
          uploadedAt: new Date().toISOString(),
        });
        renderActiveTab();
      }
    );

    const rpSampleBtn = document.getElementById("rp-sample-btn");
    if (rpSampleBtn) {
      rpSampleBtn.addEventListener("click", () => {
        loadSampleForSource("razorpay");
        renderActiveTab();
      });
    }
    const toggleBtn = document.getElementById("rp-unit-toggle");
    if (toggleBtn && stored) {
      toggleBtn.addEventListener("click", () => {
        saveStoredCsv(LS_RAZORPAY, { ...stored, inPaise: !inPaise });
        renderActiveTab();
      });
    }
    const clearBtn = document.getElementById("rp-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        delete csvUploadWarning.razorpay;
        saveStoredCsv(LS_RAZORPAY, null);
        renderActiveTab();
      });
    }

    const pal = paletteColors();
    if (hasDateChart) {
      createChart("rp-trend-chart", {
        type: "bar",
        data: {
          labels: summary.date_series.map((d) => d.date),
          datasets: [{ label: "Amount (₹)", data: summary.date_series.map((d) => d.amount), backgroundColor: pal.forest, borderRadius: 5 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ticks: { color: pal.text }, grid: { display: false } }, y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true } },
        },
      });
    }
    if (hasMethodChart) {
      const entries = Object.entries(summary.methods);
      createChart("rp-method-chart", {
        type: "doughnut",
        data: {
          labels: entries.map(([k]) => k),
          datasets: [{ data: entries.map(([, v]) => v), backgroundColor: [pal.forest, pal.terracotta, pal.sand, pal.moss, pal.slate], borderWidth: 0 }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { color: pal.text } } } },
      });
    }
  }

  function renderFlodeskTab(container) {
    const campStored = loadStoredCsv(LS_FD_CAMPAIGNS);
    const subStored = loadStoredCsv(LS_FD_SUBSCRIBERS);
    const campSum = campStored ? campStored.summary : null;
    const subSum = subStored ? subStored.summary : null;
    const campSource = "Flodesk Campaigns CSV";
    const subSource = "Flodesk Subscribers CSV";
    const campSample = Boolean(campStored && campStored.isSample);
    const subSample = Boolean(subStored && subStored.isSample);
    const fdAnySample = campSample || subSample;
    const campUpdatedAt = (campStored && campStored.uploadedAt) || "";
    const subUpdatedAt = (subStored && subStored.uploadedAt) || "";
    const fdLatestAt = [campUpdatedAt, subUpdatedAt].filter(Boolean).sort().pop() || "";

    const kpis = [];
    if (campSum) {
      kpis.push(kpiCard({ label: "Email Campaigns", value: fmtInt(campSum.campaigns_count), metricKey: "fd_campaigns_count", isManual: true, isSample: campSample, sourceLabel: campSource, updatedAt: campUpdatedAt }));
      if (hasVal(campSum.total_sent)) kpis.push(kpiCard({ label: "Total Emails Sent", value: fmtInt(campSum.total_sent), metricKey: "fd_emails_sent", isManual: true, isSample: campSample, sourceLabel: campSource, updatedAt: campUpdatedAt }));
      if (hasVal(campSum.avg_open_rate)) kpis.push(kpiCard({ label: "Avg Open Rate", value: `${fmtNum(campSum.avg_open_rate, 1)}%`, metricKey: "fd_open_rate", isManual: true, isSample: campSample, sourceLabel: campSource, updatedAt: campUpdatedAt }));
      if (hasVal(campSum.avg_click_rate)) kpis.push(kpiCard({ label: "Avg Click Rate", value: `${fmtNum(campSum.avg_click_rate, 1)}%`, metricKey: "fd_click_rate", isManual: true, isSample: campSample, sourceLabel: campSource, updatedAt: campUpdatedAt }));
      if (hasVal(campSum.ctor)) kpis.push(kpiCard({ label: "Click-to-Open Rate", value: `${fmtNum(campSum.ctor, 1)}%`, metricKey: "fd_ctor", isManual: true, isSample: campSample, sourceLabel: campSource, updatedAt: campUpdatedAt }));
      if (hasVal(campSum.avg_unsub_rate)) kpis.push(kpiCard({ label: "Avg Unsubscribe Rate", value: `${fmtNum(campSum.avg_unsub_rate, 2)}%`, metricKey: "fd_unsub_rate", isManual: true, isSample: campSample, sourceLabel: campSource, updatedAt: campUpdatedAt }));
    }
    if (subSum) {
      kpis.push(kpiCard({ label: "Total Subscribers", value: fmtInt(subSum.total_subscribers), metricKey: "fd_sub_total", isManual: true, isSample: subSample, sourceLabel: subSource, updatedAt: subUpdatedAt }));
      if (hasVal(subSum.active_subscribers)) kpis.push(kpiCard({ label: "Active Subscribers", value: fmtInt(subSum.active_subscribers), metricKey: "fd_sub_active", isManual: true, isSample: subSample, sourceLabel: subSource, updatedAt: subUpdatedAt }));
      if (hasVal(subSum.inactive_subscribers)) kpis.push(kpiCard({ label: "Unsubscribed / Bounced", value: fmtInt(subSum.inactive_subscribers), metricKey: "fd_sub_inactive", isManual: true, isSample: subSample, sourceLabel: subSource, updatedAt: subUpdatedAt }));
    }

    const hasCampChart = campSum && campSum.campaigns.some((c) => hasVal(c.open_rate) || hasVal(c.click_rate));
    const hasSegChart = subSum && subSum.segments && Object.keys(subSum.segments).length > 0;
    const hasSubGrowth = subSum && Array.isArray(subSum.growth_series) && subSum.growth_series.length > 0;

    let campTableHtml = "";
    if (campSum && campSum.campaigns.length > 0) {
      const rows = campSum.campaigns;
      const showDate = rows.some((r) => hasVal(r.date));
      const showSent = rows.some((r) => hasVal(r.sent));
      const showOpen = rows.some((r) => hasVal(r.open_rate));
      const showClick = rows.some((r) => hasVal(r.click_rate));
      campTableHtml = `
        <div class="card table-card">
          <div class="chart-header" style="margin-bottom:4px;">
            <h3>Flodesk Campaigns (${rows.length})</h3>
            ${sourceBadge({ sourceLabel: campSource, isManual: true, isSample: campSample, updatedAt: campUpdatedAt })}
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Campaign</th>
                  ${showDate ? `<th>Date</th>` : ""}
                  ${showSent ? `<th>Sent</th>` : ""}
                  ${showOpen ? `<th>Open Rate</th>` : ""}
                  ${showClick ? `<th>Click Rate</th>` : ""}
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (c) => `<tr>
                      <td><strong>${escHtml(c.name)}</strong></td>
                      ${showDate ? `<td>${escHtml(c.date || "—")}</td>` : ""}
                      ${showSent ? `<td>${hasVal(c.sent) ? fmtInt(c.sent) : "—"}</td>` : ""}
                      ${showOpen ? `<td>${hasVal(c.open_rate) ? `${fmtNum(c.open_rate, 1)}%` : "—"}</td>` : ""}
                      ${showClick ? `<td>${hasVal(c.click_rate) ? `${fmtNum(c.click_rate, 1)}%` : "—"}</td>` : ""}
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.flodesk}</span>
            <h2>Flodesk Email &amp; Audience</h2>
            ${sourceBadge({ sourceLabel: "Flodesk CSV", isManual: true, isSample: fdAnySample, updatedAt: fdLatestAt })}
          </div>
          <p class="section-subtitle">Manual CSV export upload (processed in-browser; never auto-refreshed).</p>
          ${renderProvenanceLine({ sourceLabel: "Flodesk CSV", isManual: true, isSample: fdAnySample, updatedAt: fdLatestAt })}
        </div>
        ${!campStored && !subStored ? `<button type="button" class="btn btn-secondary" id="fd-sample-btn">Load Sample Data</button>` : ""}
      </div>

      ${fdAnySample ? renderSampleBanner("Flodesk") : ""}
      <div class="privacy-banner">
        <strong>Privacy Guard:</strong> Individual subscriber emails and names are never stored or displayed; only aggregate counts, segment totals, and monthly trends are kept.
      </div>
      ${renderSchemaWarning("flodesk")}

      <div class="upload-grid-two">
        <div class="upload-zone" id="fd-camp-zone">
          <h3>${campStored ? `Campaigns: ${escHtml(campStored.fileName)}` : "Upload Flodesk Campaigns CSV"}</h3>
          <p>${campUpdatedAt ? `${campSample ? "Sample loaded" : "Last uploaded"}: <strong>${escHtml(fmtDate(campUpdatedAt))}</strong> · ` : ""}Columns supported: <code>name</code>/<code>subject</code>, <code>sent_at</code>, <code>recipients</code>, <code>opens</code>, <code>open_rate</code>, <code>clicks</code>, <code>click_rate</code>.</p>
          <div class="upload-actions">
            <label class="btn btn-primary" for="fd-camp-input">Choose Campaigns CSV</label>
            <input type="file" id="fd-camp-input" accept=".csv,text/csv" hidden />
            ${campStored ? `<button type="button" class="btn btn-ghost" id="fd-camp-clear">Clear</button>` : ""}
          </div>
        </div>

        <div class="upload-zone" id="fd-sub-zone">
          <h3>${subStored ? `Subscribers: ${escHtml(subStored.fileName)}` : "Upload Flodesk Subscribers CSV"}</h3>
          <p>${subUpdatedAt ? `${subSample ? "Sample loaded" : "Last uploaded"}: <strong>${escHtml(fmtDate(subUpdatedAt))}</strong> · ` : ""}Columns supported: <code>status</code>, <code>segments</code>/<code>tags</code>, <code>created_at</code>/<code>opted_in_at</code> (emails stripped on upload).</p>
          <div class="upload-actions">
            <label class="btn btn-primary" for="fd-sub-input">Choose Subscribers CSV</label>
            <input type="file" id="fd-sub-input" accept=".csv,text/csv" hidden />
            ${subStored ? `<button type="button" class="btn btn-ghost" id="fd-sub-clear">Clear</button>` : ""}
          </div>
        </div>
      </div>

      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        hasCampChart || hasSegChart || hasSubGrowth
          ? `<div class="chart-grid">
              ${
                hasCampChart
                  ? `<div class="card chart-card"><div class="chart-header"><h3>Campaign Open &amp; Click Rates</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: campSource, isManual: true, isSample: campSample, updatedAt: campUpdatedAt })}${infoButton("fd_campaign_chart")}</span></div><div class="chart-canvas-wrap"><canvas id="fd-camp-chart"></canvas></div></div>`
                  : ""
              }
              ${
                hasSegChart
                  ? `<div class="card chart-card"><div class="chart-header"><h3>Audience Segment Mix</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: subSource, isManual: true, isSample: subSample, updatedAt: subUpdatedAt })}${infoButton("fd_segment_chart")}</span></div><div class="chart-canvas-wrap"><canvas id="fd-seg-chart"></canvas></div></div>`
                  : ""
              }
              ${
                hasSubGrowth
                  ? `<div class="card chart-card"><div class="chart-header"><h3>Subscriber Sign-ups by Month</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: subSource, isManual: true, isSample: subSample, updatedAt: subUpdatedAt })}${infoButton("fd_sub_growth")}</span></div><div class="chart-canvas-wrap"><canvas id="fd-sub-chart"></canvas></div></div>`
                  : ""
              }
            </div>`
          : ""
      }
      ${campTableHtml}
    `;

    bindUploadZone(
      document.getElementById("fd-camp-zone"),
      document.getElementById("fd-camp-input"),
      ({ headers, rows }, fileName) => {
        const hasCampCols = headers.some((h) =>
          ["name", "campaign", "campaign_name", "subject", "email_name", "open_rate", "recipients", "sent"].includes(h)
        );
        const summary = hasCampCols ? analyzeFlodeskCampaigns(rows) : null;
        if (!summary) {
          csvUploadWarning.flodesk = {
            fileName,
            reason: csvFailureReason(headers, rows.length, "Flodesk", "No expected Flodesk campaign columns matched."),
            foundHeaders: headers,
            expected: ["name", "subject", "recipients", "open_rate", "click_rate"],
          };
          renderActiveTab();
          return;
        }
        delete csvUploadWarning.flodesk;
        saveStoredCsv(LS_FD_CAMPAIGNS, { fileName, summary, uploadedAt: new Date().toISOString() });
        renderActiveTab();
      }
    );
    bindUploadZone(
      document.getElementById("fd-sub-zone"),
      document.getElementById("fd-sub-input"),
      ({ headers, rows }, fileName) => {
        const hasSubCols = headers.some((h) =>
          ["status", "subscriber_status", "segments", "segment", "tags", "created_at", "opted_in_at", "email"].includes(h)
        );
        const summary = hasSubCols ? analyzeFlodeskSubscribers(rows) : null;
        if (!summary) {
          csvUploadWarning.flodesk = {
            fileName,
            reason: csvFailureReason(headers, rows.length, "Flodesk", "No expected Flodesk subscriber columns matched."),
            foundHeaders: headers,
            expected: ["status", "segments", "tags", "created_at", "opted_in_at"],
          };
          renderActiveTab();
          return;
        }
        delete csvUploadWarning.flodesk;
        saveStoredCsv(LS_FD_SUBSCRIBERS, { fileName, summary, uploadedAt: new Date().toISOString() });
        renderActiveTab();
      }
    );

    const fdSampleBtn = document.getElementById("fd-sample-btn");
    if (fdSampleBtn) {
      fdSampleBtn.addEventListener("click", () => {
        loadSampleForSource("flodesk");
        renderActiveTab();
      });
    }
    const cClear = document.getElementById("fd-camp-clear");
    if (cClear) cClear.addEventListener("click", () => { delete csvUploadWarning.flodesk; saveStoredCsv(LS_FD_CAMPAIGNS, null); renderActiveTab(); });
    const sClear = document.getElementById("fd-sub-clear");
    if (sClear) sClear.addEventListener("click", () => { delete csvUploadWarning.flodesk; saveStoredCsv(LS_FD_SUBSCRIBERS, null); renderActiveTab(); });

    const pal = paletteColors();
    if (hasCampChart) {
      const top = campSum.campaigns.slice(0, 10);
      createChart("fd-camp-chart", {
        type: "bar",
        data: {
          labels: top.map((c) => (c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name)),
          datasets: [
            { label: "Open Rate (%)", data: top.map((c) => c.open_rate ?? 0), backgroundColor: pal.forest, borderRadius: 4 },
            { label: "Click Rate (%)", data: top.map((c) => c.click_rate ?? 0), backgroundColor: pal.terracotta, borderRadius: 4 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom", labels: { color: pal.text } } },
          scales: { x: { ticks: { color: pal.text }, grid: { display: false } }, y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true } },
        },
      });
    }
    if (hasSegChart) {
      const entries = Object.entries(subSum.segments).slice(0, 8);
      createChart("fd-seg-chart", {
        type: "doughnut",
        data: {
          labels: entries.map(([k]) => k),
          datasets: [{ data: entries.map(([, v]) => v), backgroundColor: [pal.forest, pal.terracotta, pal.sand, pal.moss, pal.slate], borderWidth: 0 }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { color: pal.text } } } },
      });
    }
    if (hasSubGrowth) {
      createChart("fd-sub-chart", {
        type: "line",
        data: {
          labels: subSum.growth_series.map((g) => g.month),
          datasets: [{ label: "New Subscribers", data: subSum.growth_series.map((g) => g.count), borderColor: pal.forest, backgroundColor: pal.forest, tension: 0.25 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ticks: { color: pal.text }, grid: { display: false } }, y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true } },
        },
      });
    }
  }

  function detectGscCsvType(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const keys = Object.keys(rows[0]);
    if (keys.some((k) => ["top_queries", "query", "queries", "keyword"].includes(k))) return "queries";
    if (keys.some((k) => ["top_pages", "page", "pages", "url", "landing_page"].includes(k))) return "pages";
    if (keys.some((k) => ["date", "dates"].includes(k))) return "dates";
    if (keys.some((k) => ["device", "devices"].includes(k))) return "devices";
    if (keys.some((k) => ["country", "countries"].includes(k))) return "countries";
    return null;
  }

  function summarizeGscRows(rows, dimAliases) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    let totalClicks = 0;
    let totalImpressions = 0;
    let hasClicks = false;
    let hasImpr = false;
    let weightedPosSum = 0;
    let posSum = 0;
    let posCount = 0;
    const ctrs = [];
    const items = [];

    for (const r of rows) {
      const dim = pickCol(r, dimAliases);
      const clicks = parseNumVal(pickCol(r, ["clicks"]));
      const impressions = parseNumVal(pickCol(r, ["impressions"]));
      let ctr = parseNumVal(pickCol(r, ["ctr"]));
      const pos = parseNumVal(pickCol(r, ["position", "avg_position"]));

      if (clicks !== null) { hasClicks = true; totalClicks += clicks; }
      if (impressions !== null) { hasImpr = true; totalImpressions += impressions; }
      if (ctr === null && clicks !== null && impressions && impressions > 0) {
        ctr = (clicks / impressions) * 100;
      }
      if (ctr !== null) ctrs.push(ctr);
      if (pos !== null) {
        posSum += pos;
        posCount++;
        if (impressions !== null && impressions > 0) weightedPosSum += pos * impressions;
      }
      if (dim !== null) {
        items.push({ dim, clicks, impressions, ctr, position: pos });
      }
    }

    const out = { items };
    if (hasClicks) out.total_clicks = totalClicks;
    if (hasImpr) out.total_impressions = totalImpressions;
    if (hasClicks && hasImpr && totalImpressions > 0) {
      out.avg_ctr = (totalClicks / totalImpressions) * 100;
    } else if (ctrs.length) {
      out.avg_ctr = ctrs.reduce((a, b) => a + b, 0) / ctrs.length;
    }
    if (posCount > 0) {
      out.avg_position =
        hasImpr && totalImpressions > 0 && weightedPosSum > 0
          ? weightedPosSum / totalImpressions
          : posSum / posCount;
    }
    return out;
  }

  function analyzeGscStore(store) {
    if (!store || typeof store !== "object") return null;
    const dates = store.dates ? summarizeGscRows(store.dates.rows, ["date", "dates"]) : null;
    const queries = store.queries ? summarizeGscRows(store.queries.rows, ["top_queries", "query", "queries", "keyword"]) : null;
    const pages = store.pages ? summarizeGscRows(store.pages.rows, ["top_pages", "page", "pages", "url", "landing_page"]) : null;
    const devices = store.devices ? summarizeGscRows(store.devices.rows, ["device", "devices"]) : null;
    const countries = store.countries ? summarizeGscRows(store.countries.rows, ["country", "countries"]) : null;

    if (!dates && !queries && !pages && !devices && !countries) return null;
    // Prefer site-wide Dates, then Devices/Countries/Pages, then Queries for headline totals
    const headline = dates || devices || countries || pages || queries;
    return { headline, dates, queries, pages, devices, countries };
  }

  function renderGscTable(title, metricKey, summary, dimLabel, updatedAt = "", isSample = false) {
    if (!summary || !summary.items || summary.items.length === 0) return "";
    const rows = summary.items.slice(0, 20);
    const showClicks = rows.some((r) => hasVal(r.clicks));
    const showImpr = rows.some((r) => hasVal(r.impressions));
    const showCtr = rows.some((r) => hasVal(r.ctr));
    const showPos = rows.some((r) => hasVal(r.position));

    return `
      <div class="card table-card">
        <div class="chart-header" style="margin-bottom:4px;">
          <h3>${escHtml(title)} (${rows.length})</h3>
          <span class="kpi-badges">${sourceBadge({ sourceLabel: "Search Console CSV", isManual: true, isSample, updatedAt })}${infoButton(metricKey)}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escHtml(dimLabel)}</th>
                ${showClicks ? `<th>Clicks</th>` : ""}
                ${showImpr ? `<th>Impressions</th>` : ""}
                ${showCtr ? `<th>CTR</th>` : ""}
                ${showPos ? `<th>Position</th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `<tr>
                    <td><strong>${escHtml(r.dim)}</strong></td>
                    ${showClicks ? `<td>${hasVal(r.clicks) ? fmtInt(r.clicks) : "—"}</td>` : ""}
                    ${showImpr ? `<td>${hasVal(r.impressions) ? fmtInt(r.impressions) : "—"}</td>` : ""}
                    ${showCtr ? `<td>${hasVal(r.ctr) ? `${fmtNum(r.ctr, 2)}%` : "—"}</td>` : ""}
                    ${showPos ? `<td>${hasVal(r.position) ? fmtNum(r.position, 1) : "—"}</td>` : ""}
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderGscTab(container) {
    const store = loadStoredCsv(LS_GSC) || {};
    const gsc = analyzeGscStore(store);
    const loadedTypes = Object.entries(store).filter(([, v]) => v && Array.isArray(v.rows));
    const gscSource = "Search Console CSV";
    const gscSample = isStoreSample(store);
    const gscUpdatedAt = latestUploadedAt(store);
    const gscTime = (k) => (store[k] && store[k].uploadedAt) || gscUpdatedAt;
    const gscIsSample = (k) => Boolean((store[k] && store[k].isSample) || gscSample);

    const kpis = [];
    if (gsc && gsc.headline) {
      const h = gsc.headline;
      if (hasVal(h.total_clicks)) kpis.push(kpiCard({ label: "Total Search Clicks", value: fmtInt(h.total_clicks), metricKey: "gsc_clicks", isManual: true, isSample: gscSample, sourceLabel: gscSource, updatedAt: gscUpdatedAt }));
      if (hasVal(h.total_impressions)) kpis.push(kpiCard({ label: "Total Impressions", value: fmtInt(h.total_impressions), metricKey: "gsc_impressions", isManual: true, isSample: gscSample, sourceLabel: gscSource, updatedAt: gscUpdatedAt }));
      if (hasVal(h.avg_ctr)) kpis.push(kpiCard({ label: "Average CTR", value: `${fmtNum(h.avg_ctr, 2)}%`, metricKey: "gsc_ctr", isManual: true, isSample: gscSample, sourceLabel: gscSource, updatedAt: gscUpdatedAt }));
      if (hasVal(h.avg_position)) kpis.push(kpiCard({ label: "Average Position", value: fmtNum(h.avg_position, 1), metricKey: "gsc_position", isManual: true, isSample: gscSample, sourceLabel: gscSource, updatedAt: gscUpdatedAt }));
    }

    const hasDateChart = gsc && gsc.dates && gsc.dates.items.length > 0;
    const hasQueryChart = gsc && gsc.queries && gsc.queries.items.some((i) => hasVal(i.clicks));
    const hasDeviceChart = gsc && gsc.devices && gsc.devices.items.some((i) => hasVal(i.clicks));

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.gsc}</span>
            <h2>Google Search Console</h2>
            ${sourceBadge({ sourceLabel: gscSource, isManual: true, isSample: gscSample, updatedAt: gscUpdatedAt })}
          </div>
          <p class="section-subtitle">Manual CSV export upload from Google Search Console → Performance → Export → Download CSV (never auto-refreshed).</p>
          ${renderProvenanceLine({ sourceLabel: gscSource, isManual: true, isSample: gscSample, updatedAt: gscUpdatedAt })}
        </div>
      </div>
      ${gscSample ? renderSampleBanner("Search Console") : ""}
      ${renderSchemaWarning("gsc")}

      <div class="upload-zone" id="gsc-upload-zone">
        <h3>${loadedTypes.length ? `Loaded ${loadedTypes.length} GSC Dataset(s)` : "Upload Google Search Console CSV Exports"}</h3>
        <p>${gscUpdatedAt ? `${gscSample ? "Sample loaded" : "Last uploaded"}: <strong>${escHtml(fmtDate(gscUpdatedAt))}</strong> · ` : ""}Select or drop one or more exported CSV files (<code>Queries.csv</code>, <code>Pages.csv</code>, <code>Dates.csv</code> / <code>Chart.csv</code>, <code>Devices.csv</code>, <code>Countries.csv</code>). Types are auto-detected.</p>
        ${
          loadedTypes.length
            ? `<div class="gsc-file-pills">
                ${loadedTypes
                  .map(
                    ([type, info]) =>
                      `<span class="gsc-file-pill">${escHtml(type.toUpperCase())}: ${escHtml(info.fileName)} <button type="button" class="gsc-pill-remove" data-gsc-type="${escHtml(type)}" aria-label="Remove ${escHtml(type)}">×</button></span>`
                  )
                  .join("")}
              </div>`
            : ""
        }
        <div class="upload-actions">
          <label class="btn btn-primary" for="gsc-csv-input">Choose GSC CSV File(s)</label>
          <input type="file" id="gsc-csv-input" accept=".csv,text/csv" multiple hidden />
          ${!loadedTypes.length ? `<button type="button" class="btn btn-secondary" id="gsc-sample-btn">Load Sample Data</button>` : ""}
          ${loadedTypes.length ? `<button type="button" class="btn btn-ghost" id="gsc-clear-btn">${gscSample ? "Clear Sample Data" : "Clear All GSC CSVs"}</button>` : ""}
        </div>
      </div>

      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        hasDateChart || hasQueryChart || hasDeviceChart
          ? `<div class="chart-grid">
              ${hasDateChart ? `<div class="card chart-card"><div class="chart-header"><h3>Search Clicks &amp; Impressions Over Time</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: gscSource, isManual: true, isSample: gscIsSample("dates"), updatedAt: gscTime("dates") })}${infoButton("gsc_trend")}</span></div><div class="chart-canvas-wrap"><canvas id="gsc-trend-chart"></canvas></div></div>` : ""}
              ${hasQueryChart ? `<div class="card chart-card"><div class="chart-header"><h3>Top Queries by Clicks</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: gscSource, isManual: true, isSample: gscIsSample("queries"), updatedAt: gscTime("queries") })}${infoButton("gsc_queries")}</span></div><div class="chart-canvas-wrap"><canvas id="gsc-queries-chart"></canvas></div></div>` : ""}
              ${hasDeviceChart ? `<div class="card chart-card"><div class="chart-header"><h3>Clicks by Device</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: gscSource, isManual: true, isSample: gscIsSample("devices"), updatedAt: gscTime("devices") })}${infoButton("gsc_devices")}</span></div><div class="chart-canvas-wrap"><canvas id="gsc-devices-chart"></canvas></div></div>` : ""}
            </div>`
          : ""
      }
      ${gsc ? renderGscTable("Top Search Queries", "gsc_queries", gsc.queries, "Query", gscTime("queries"), gscIsSample("queries")) : ""}
      ${gsc ? renderGscTable("Top Landing Pages", "gsc_pages", gsc.pages, "Page URL", gscTime("pages"), gscIsSample("pages")) : ""}
      ${gsc ? renderGscTable("Top Countries", "gsc_countries", gsc.countries, "Country", gscTime("countries"), gscIsSample("countries")) : ""}
    `;

    const gscDimCols = {
      queries: ["top_queries", "query", "queries", "keyword"],
      pages: ["top_pages", "page", "pages", "url", "landing_page"],
      dates: ["date", "dates"],
      devices: ["device", "devices"],
      countries: ["country", "countries"],
    };

    const handleFiles = async (fileList) => {
      const nextStore = { ...(loadStoredCsv(LS_GSC) || {}) };
      const unmatched = [];
      for (const file of Array.from(fileList || [])) {
        const text = await file.text();
        const { headers, rows } = parseCsvWithMeta(text);
        const kind = detectGscCsvType(rows);
        const summary = kind ? summarizeGscRows(rows, gscDimCols[kind]) : null;
        const hasMetrics = Boolean(
          summary &&
            (hasVal(summary.total_clicks) ||
              hasVal(summary.total_impressions) ||
              hasVal(summary.avg_ctr) ||
              hasVal(summary.avg_position))
        );
        if (kind && hasMetrics) {
          nextStore[kind] = { fileName: file.name, rows, uploadedAt: new Date().toISOString() };
        } else {
          unmatched.push({ fileName: file.name, headers, rowCount: rows.length, kind });
        }
      }
      if (unmatched.length > 0) {
        const last = unmatched[unmatched.length - 1];
        csvUploadWarning.gsc = {
          fileName: unmatched.map((u) => u.fileName).join(", "),
          reason: csvFailureReason(last.headers, last.rowCount, "Search Console", "Could not detect Search Console CSV type or required metric columns."),
          foundHeaders: last.headers,
          expected: ["top_queries", "top_pages", "date", "device", "country"],
        };
      } else {
        delete csvUploadWarning.gsc;
      }
      saveStoredCsv(LS_GSC, Object.keys(nextStore).length ? nextStore : null);
      renderActiveTab();
    };

    const gscZone = document.getElementById("gsc-upload-zone");
    const gscInput = document.getElementById("gsc-csv-input");
    gscInput.addEventListener("change", () => {
      const files = Array.from(gscInput.files || []);
      if (!files.length) return;
      gscInput.value = "";
      handleFiles(files);
    });
    gscZone.addEventListener("dragover", (e) => { e.preventDefault(); gscZone.classList.add("drag-over"); });
    gscZone.addEventListener("dragleave", () => gscZone.classList.remove("drag-over"));
    gscZone.addEventListener("drop", (e) => {
      e.preventDefault();
      gscZone.classList.remove("drag-over");
      handleFiles(e.dataTransfer && e.dataTransfer.files);
    });

    container.querySelectorAll(".gsc-pill-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.getAttribute("data-gsc-type");
        const nextStore = { ...(loadStoredCsv(LS_GSC) || {}) };
        delete nextStore[type];
        saveStoredCsv(LS_GSC, Object.keys(nextStore).length ? nextStore : null);
        renderActiveTab();
      });
    });

    const gscSampleBtn = document.getElementById("gsc-sample-btn");
    if (gscSampleBtn) {
      gscSampleBtn.addEventListener("click", () => {
        loadSampleForSource("gsc");
        renderActiveTab();
      });
    }
    const clearBtn = document.getElementById("gsc-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        delete csvUploadWarning.gsc;
        saveStoredCsv(LS_GSC, null);
        renderActiveTab();
      });
    }

    const pal = paletteColors();
    if (hasDateChart) {
      const sortedDates = gsc.dates.items.slice().sort((a, b) => a.dim.localeCompare(b.dim));
      createChart("gsc-trend-chart", {
        type: "line",
        data: {
          labels: sortedDates.map((d) => d.dim),
          datasets: [
            { label: "Clicks", data: sortedDates.map((d) => d.clicks ?? 0), borderColor: pal.forest, backgroundColor: pal.forest, yAxisID: "yC", tension: 0.2 },
            { label: "Impressions", data: sortedDates.map((d) => d.impressions ?? 0), borderColor: pal.terracotta, backgroundColor: pal.terracotta, yAxisID: "yI", tension: 0.2 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom", labels: { color: pal.text } } },
          scales: {
            x: { ticks: { color: pal.text }, grid: { display: false } },
            yC: { type: "linear", position: "left", ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true },
            yI: { type: "linear", position: "right", ticks: { color: pal.text }, grid: { display: false }, beginAtZero: true },
          },
        },
      });
    }
    if (hasQueryChart) {
      const topQ = gsc.queries.items.slice(0, 10);
      createChart("gsc-queries-chart", {
        type: "bar",
        data: {
          labels: topQ.map((q) => (q.dim.length > 22 ? `${q.dim.slice(0, 22)}…` : q.dim)),
          datasets: [{ label: "Clicks", data: topQ.map((q) => q.clicks ?? 0), backgroundColor: pal.forest, borderRadius: 4 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ticks: { color: pal.text }, grid: { display: false } }, y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true } },
        },
      });
    }
    if (hasDeviceChart) {
      const devs = gsc.devices.items;
      createChart("gsc-devices-chart", {
        type: "doughnut",
        data: {
          labels: devs.map((d) => d.dim),
          datasets: [{ data: devs.map((d) => d.clicks ?? 0), backgroundColor: [pal.forest, pal.terracotta, pal.sand], borderWidth: 0 }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { color: pal.text } } } },
      });
    }
  }

  // Google Analytics (GA4) Manual CSV Parser & Tab
  function detectGa4CsvType(headers) {
    if (headers.some((h) => ["session_default_channel_group", "default_channel_group", "channel", "session_source_medium", "source_medium"].includes(h))) return "channels";
    if (headers.some((h) => ["page_path_and_screen_class", "page_path", "page_title", "page_location"].includes(h))) return "pages";
    if (headers.some((h) => ["date", "nth_day"].includes(h))) return "dates";
    if (headers.some((h) => ["sessions", "active_users", "total_users", "views", "engaged_sessions"].includes(h))) return "channels";
    return null;
  }

  function summarizeGa4Rows(rows, dimAliases) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    let totalUsers = 0;
    let totalSessions = 0;
    let totalEngaged = 0;
    let totalViews = 0;
    let totalConv = 0;
    let hasUsers = false;
    let hasSessions = false;
    let hasEngaged = false;
    let hasViews = false;
    let hasConv = false;
    const engRates = [];
    const items = [];

    for (const r of rows) {
      const dim = pickCol(r, dimAliases) || `Row ${items.length + 1}`;
      const users = parseNumVal(pickCol(r, ["active_users", "total_users", "users"]));
      const sessions = parseNumVal(pickCol(r, ["sessions"]));
      const engaged = parseNumVal(pickCol(r, ["engaged_sessions"]));
      let engRate = parseNumVal(pickCol(r, ["engagement_rate"]));
      const views = parseNumVal(pickCol(r, ["views", "screen_page_views", "pageviews"]));
      const conv = parseNumVal(pickCol(r, ["key_events", "conversions"]));

      if (users !== null) { hasUsers = true; totalUsers += users; }
      if (sessions !== null) { hasSessions = true; totalSessions += sessions; }
      if (engaged !== null) { hasEngaged = true; totalEngaged += engaged; }
      if (views !== null) { hasViews = true; totalViews += views; }
      if (conv !== null) { hasConv = true; totalConv += conv; }
      if (engRate !== null) {
        if (engRate > 0 && engRate <= 1) engRate = engRate * 100;
        engRates.push(engRate);
      }

      items.push({ dim, users, sessions, engaged, eng_rate: engRate, views, conversions: conv });
    }

    if (!hasUsers && !hasSessions && !hasViews) return null;
    const out = { items };
    if (hasUsers) out.total_users = totalUsers;
    if (hasSessions) out.total_sessions = totalSessions;
    if (hasEngaged) out.total_engaged = totalEngaged;
    if (hasViews) out.total_views = totalViews;
    if (hasConv) out.total_conversions = totalConv;
    if (hasEngaged && hasSessions && totalSessions > 0) {
      out.engagement_rate = (totalEngaged / totalSessions) * 100;
    } else if (engRates.length) {
      out.engagement_rate = engRates.reduce((a, b) => a + b, 0) / engRates.length;
    }
    return out;
  }

  function analyzeGa4Store(store) {
    if (!store || typeof store !== "object") return null;
    const channels = store.channels ? store.channels.summary : null;
    const pages = store.pages ? store.pages.summary : null;
    const dates = store.dates ? store.dates.summary : null;
    if (!channels && !pages && !dates) return null;
    const headline = dates || channels || pages;
    return { headline, channels, pages, dates };
  }

  function renderGa4Tab(container) {
    const store = loadStoredCsv(LS_GA4) || {};
    const ga4 = analyzeGa4Store(store);
    const loadedTypes = Object.entries(store).filter(([, v]) => v && v.summary);
    const ga4Source = "GA4 CSV";
    const ga4Sample = isStoreSample(store);
    const ga4UpdatedAt = latestUploadedAt(store);
    const ga4Time = (k) => (store[k] && store[k].uploadedAt) || ga4UpdatedAt;
    const ga4IsSample = (k) => Boolean((store[k] && store[k].isSample) || ga4Sample);

    const kpis = [];
    if (ga4 && ga4.headline) {
      const h = ga4.headline;
      if (hasVal(h.total_users)) kpis.push(kpiCard({ label: "Website Users", value: fmtInt(h.total_users), metricKey: "ga4_users", isManual: true, isSample: ga4Sample, sourceLabel: ga4Source, updatedAt: ga4UpdatedAt }));
      if (hasVal(h.total_sessions)) kpis.push(kpiCard({ label: "Sessions", value: fmtInt(h.total_sessions), metricKey: "ga4_sessions", isManual: true, isSample: ga4Sample, sourceLabel: ga4Source, updatedAt: ga4UpdatedAt }));
      if (hasVal(h.total_engaged)) kpis.push(kpiCard({ label: "Engaged Sessions", value: fmtInt(h.total_engaged), metricKey: "ga4_engaged_sessions", isManual: true, isSample: ga4Sample, sourceLabel: ga4Source, updatedAt: ga4UpdatedAt }));
      if (hasVal(h.engagement_rate)) kpis.push(kpiCard({ label: "Engagement Rate", value: `${fmtNum(h.engagement_rate, 1)}%`, metricKey: "ga4_engagement_rate", isManual: true, isSample: ga4Sample, sourceLabel: ga4Source, updatedAt: ga4UpdatedAt }));
      if (hasVal(h.total_views)) kpis.push(kpiCard({ label: "Pageviews", value: fmtInt(h.total_views), metricKey: "ga4_views", isManual: true, isSample: ga4Sample, sourceLabel: ga4Source, updatedAt: ga4UpdatedAt }));
      if (hasVal(h.total_conversions)) kpis.push(kpiCard({ label: "Key Events / Conversions", value: fmtInt(h.total_conversions), metricKey: "ga4_conversions", isManual: true, isSample: ga4Sample, sourceLabel: ga4Source, updatedAt: ga4UpdatedAt }));
    }

    const hasChannelChart = ga4 && ga4.channels && ga4.channels.items.some((i) => hasVal(i.sessions));
    const hasDateChart = ga4 && ga4.dates && ga4.dates.items.some((i) => hasVal(i.sessions));

    const pagesTableHtml =
      ga4 && ga4.pages && ga4.pages.items.length
        ? `<div class="card table-card">
            <div class="chart-header" style="margin-bottom:4px;">
              <h3>Top Pages (${Math.min(ga4.pages.items.length, 20)})</h3>
              <span class="kpi-badges">${sourceBadge({ sourceLabel: ga4Source, isManual: true, isSample: ga4IsSample("pages"), updatedAt: ga4Time("pages") })}${infoButton("ga4_pages")}</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Page</th><th>Views</th><th>Users</th><th>Engagement Rate</th></tr></thead>
                <tbody>
                  ${ga4.pages.items
                    .slice(0, 20)
                    .map(
                      (p) => `<tr>
                        <td><strong>${escHtml(p.dim)}</strong></td>
                        <td>${hasVal(p.views) ? fmtInt(p.views) : "—"}</td>
                        <td>${hasVal(p.users) ? fmtInt(p.users) : "—"}</td>
                        <td>${hasVal(p.eng_rate) ? `${fmtNum(p.eng_rate, 1)}%` : "—"}</td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>`
        : "";

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title-row">
            <span class="section-icon" aria-hidden="true">${SECTION_ICONS.ga4}</span>
            <h2>Google Analytics (GA4)</h2>
            ${sourceBadge({ sourceLabel: ga4Source, isManual: true, isSample: ga4Sample, updatedAt: ga4UpdatedAt })}
          </div>
          <p class="section-subtitle">Manual CSV export upload from GA4 → Reports → Export CSV (handles GA4 comment headers automatically; never auto-refreshed).</p>
          ${renderProvenanceLine({ sourceLabel: ga4Source, isManual: true, isSample: ga4Sample, updatedAt: ga4UpdatedAt })}
        </div>
      </div>
      ${ga4Sample ? renderSampleBanner("Google Analytics (GA4)") : ""}
      ${renderSchemaWarning("ga4")}

      <div class="upload-zone" id="ga4-upload-zone">
        <h3>${loadedTypes.length ? `Loaded ${loadedTypes.length} GA4 Dataset(s)` : "Upload Google Analytics (GA4) CSV Exports"}</h3>
        <p>${ga4UpdatedAt ? `${ga4Sample ? "Sample loaded" : "Last uploaded"}: <strong>${escHtml(fmtDate(ga4UpdatedAt))}</strong> · ` : ""}Select or drop GA4 CSV exports (Traffic Acquisition / Channels, Pages &amp; Screens, or Daily Overview). Supports columns like <code>Session default channel group</code>, <code>Page path</code>, <code>Sessions</code>, <code>Active users</code>, <code>Engaged sessions</code>, <code>Views</code>.</p>
        ${
          loadedTypes.length
            ? `<div class="gsc-file-pills">
                ${loadedTypes
                  .map(
                    ([type, info]) =>
                      `<span class="gsc-file-pill">${escHtml(type.toUpperCase())}: ${escHtml(info.fileName)} <button type="button" class="gsc-pill-remove ga4-pill-remove" data-ga4-type="${escHtml(type)}" aria-label="Remove ${escHtml(type)}">×</button></span>`
                  )
                  .join("")}
              </div>`
            : ""
        }
        <div class="upload-actions">
          <label class="btn btn-primary" for="ga4-csv-input">Choose GA4 CSV File(s)</label>
          <input type="file" id="ga4-csv-input" accept=".csv,text/csv" multiple hidden />
          ${!loadedTypes.length ? `<button type="button" class="btn btn-secondary" id="ga4-sample-btn">Load Sample Data</button>` : ""}
          ${loadedTypes.length ? `<button type="button" class="btn btn-ghost" id="ga4-clear-btn">${ga4Sample ? "Clear Sample Data" : "Clear GA4 CSVs"}</button>` : ""}
        </div>
      </div>

      ${kpis.length ? `<div class="kpi-grid">${kpis.join("")}</div>` : ""}
      ${
        hasChannelChart || hasDateChart
          ? `<div class="chart-grid">
              ${hasChannelChart ? `<div class="card chart-card"><div class="chart-header"><h3>Sessions by Acquisition Channel</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: ga4Source, isManual: true, isSample: ga4IsSample("channels"), updatedAt: ga4Time("channels") })}${infoButton("ga4_channels")}</span></div><div class="chart-canvas-wrap"><canvas id="ga4-channels-chart"></canvas></div></div>` : ""}
              ${hasDateChart ? `<div class="card chart-card"><div class="chart-header"><h3>Sessions Over Time</h3><span class="kpi-badges">${sourceBadge({ sourceLabel: ga4Source, isManual: true, isSample: ga4IsSample("dates"), updatedAt: ga4Time("dates") })}${infoButton("ga4_trend")}</span></div><div class="chart-canvas-wrap"><canvas id="ga4-trend-chart"></canvas></div></div>` : ""}
            </div>`
          : ""
      }
      ${pagesTableHtml}
    `;

    const handleGa4Files = async (fileList) => {
      const nextStore = { ...(loadStoredCsv(LS_GA4) || {}) };
      const unmatched = [];
      const dimMap = {
        channels: ["session_default_channel_group", "default_channel_group", "channel", "session_source_medium", "source_medium"],
        pages: ["page_path_and_screen_class", "page_path", "page_title", "page_location"],
        dates: ["date", "nth_day"],
      };
      for (const file of Array.from(fileList || [])) {
        const text = await file.text();
        const { headers, rows } = parseCsvWithMeta(text);
        const kind = detectGa4CsvType(headers);
        const summary = kind ? summarizeGa4Rows(rows, dimMap[kind]) : null;
        if (kind && summary) {
          nextStore[kind] = { fileName: file.name, summary, uploadedAt: new Date().toISOString() };
        } else {
          unmatched.push({ fileName: file.name, headers, rowCount: rows.length });
        }
      }
      if (unmatched.length > 0) {
        const last = unmatched[unmatched.length - 1];
        csvUploadWarning.ga4 = {
          fileName: unmatched.map((u) => u.fileName).join(", "),
          reason: csvFailureReason(last.headers, last.rowCount, "GA4", "No expected GA4 metric columns matched."),
          foundHeaders: last.headers,
          expected: ["sessions", "active_users", "total_users", "views", "engaged_sessions"],
        };
      } else {
        delete csvUploadWarning.ga4;
      }
      saveStoredCsv(LS_GA4, Object.keys(nextStore).length ? nextStore : null);
      renderActiveTab();
    };

    const ga4Zone = document.getElementById("ga4-upload-zone");
    const ga4Input = document.getElementById("ga4-csv-input");
    ga4Input.addEventListener("change", () => {
      const files = Array.from(ga4Input.files || []);
      if (!files.length) return;
      ga4Input.value = "";
      handleGa4Files(files);
    });
    ga4Zone.addEventListener("dragover", (e) => { e.preventDefault(); ga4Zone.classList.add("drag-over"); });
    ga4Zone.addEventListener("dragleave", () => ga4Zone.classList.remove("drag-over"));
    ga4Zone.addEventListener("drop", (e) => {
      e.preventDefault();
      ga4Zone.classList.remove("drag-over");
      handleGa4Files(e.dataTransfer && e.dataTransfer.files);
    });

    container.querySelectorAll(".ga4-pill-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.getAttribute("data-ga4-type");
        const nextStore = { ...(loadStoredCsv(LS_GA4) || {}) };
        delete nextStore[type];
        saveStoredCsv(LS_GA4, Object.keys(nextStore).length ? nextStore : null);
        renderActiveTab();
      });
    });

    const ga4SampleBtn = document.getElementById("ga4-sample-btn");
    if (ga4SampleBtn) {
      ga4SampleBtn.addEventListener("click", () => {
        loadSampleForSource("ga4");
        renderActiveTab();
      });
    }
    const clearBtn = document.getElementById("ga4-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        delete csvUploadWarning.ga4;
        saveStoredCsv(LS_GA4, null);
        renderActiveTab();
      });
    }

    const pal = paletteColors();
    if (hasChannelChart) {
      const ch = ga4.channels.items.slice(0, 8);
      createChart("ga4-channels-chart", {
        type: "doughnut",
        data: {
          labels: ch.map((c) => c.dim),
          datasets: [{ data: ch.map((c) => c.sessions ?? 0), backgroundColor: [pal.forest, pal.terracotta, pal.sand, pal.moss, pal.slate], borderWidth: 0 }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { color: pal.text } } } },
      });
    }
    if (hasDateChart) {
      const ds = ga4.dates.items.slice().sort((a, b) => a.dim.localeCompare(b.dim));
      createChart("ga4-trend-chart", {
        type: "line",
        data: {
          labels: ds.map((d) => d.dim),
          datasets: [{ label: "Sessions", data: ds.map((d) => d.sessions ?? 0), borderColor: pal.forest, backgroundColor: pal.forest, tension: 0.25 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ticks: { color: pal.text }, grid: { display: false } }, y: { ticks: { color: pal.text }, grid: { color: pal.grid }, beginAtZero: true } },
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // Tab Management
  // -------------------------------------------------------------------------

  function getAvailableTabs(data) {
    const tabs = [];
    const sources = (data && data.sources) || {};
    if (data && data.overall) tabs.push({ id: "overall", label: "Overall", stale: false });
    for (const key of ["youtube", "instagram", "linkedin"]) {
      if (sources[key]) {
        tabs.push({
          id: key,
          label: sources[key].label || key.charAt(0).toUpperCase() + key.slice(1),
          stale: Boolean(sources[key].stale),
        });
      }
    }
    if (sources.google_reviews) {
      tabs.push({ id: "google_reviews", label: "Google Reviews", stale: Boolean(sources.google_reviews.stale) });
    }
    if (sources.media_mentions) {
      tabs.push({ id: "media_mentions", label: "Media Mentions", stale: Boolean(sources.media_mentions.stale) });
    }
    if (sources.seo) {
      tabs.push({ id: "seo", label: "SEO", stale: Boolean(sources.seo.stale) });
    }
    if (sources.performance) {
      tabs.push({ id: "performance", label: "Performance", stale: Boolean(sources.performance.stale) });
    }
    // Manual CSV upload tabs are always available
    tabs.push({ id: "ga4", label: "Google Analytics", stale: false });
    tabs.push({ id: "gsc", label: "Search Console", stale: false });
    tabs.push({ id: "razorpay", label: "Razorpay", stale: false });
    tabs.push({ id: "flodesk", label: "Flodesk", stale: false });
    return tabs;
  }

  function renderActiveTab() {
    destroyActiveCharts();
    const panelsEl = document.getElementById("tab-panels");
    panelsEl.innerHTML = "";
    const panel = document.createElement("section");
    panel.setAttribute("role", "tabpanel");
    panelsEl.appendChild(panel);

    const sources = (dashboardData && dashboardData.sources) || {};
    if (activeTabId === "overall" && dashboardData && dashboardData.overall) {
      renderOverallTab(panel);
    } else if (["youtube", "instagram", "linkedin"].includes(activeTabId) && sources[activeTabId]) {
      renderSocialTab(panel, activeTabId, sources[activeTabId]);
    } else if (activeTabId === "google_reviews" && sources.google_reviews) {
      renderGoogleReviewsTab(panel, sources.google_reviews);
    } else if (activeTabId === "media_mentions" && sources.media_mentions) {
      renderMediaMentionsTab(panel, sources.media_mentions);
    } else if (activeTabId === "seo" && sources.seo) {
      renderSeoTab(panel, sources.seo);
    } else if (activeTabId === "performance" && sources.performance) {
      renderPerformanceTab(panel, sources.performance);
    } else if (activeTabId === "ga4") {
      renderGa4Tab(panel);
    } else if (activeTabId === "gsc") {
      renderGscTab(panel);
    } else if (activeTabId === "razorpay") {
      renderRazorpayTab(panel);
    } else if (activeTabId === "flodesk") {
      renderFlodeskTab(panel);
    }
  }

  function selectTab(tabId) {
    if (!tabId) return;
    activeTabId = tabId;
    if (currentTabs.length) renderTabs(currentTabs);
    renderActiveTab();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderTabs(tabs) {
    currentTabs = tabs;
    const bar = document.getElementById("tab-bar");
    bar.innerHTML = "";
    tabs.forEach((tab) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", tab.id === activeTabId ? "true" : "false");
      const iconHtml = SECTION_ICONS[tab.id]
        ? `<span class="tab-icon" aria-hidden="true">${SECTION_ICONS[tab.id]}</span>`
        : "";
      btn.innerHTML = `${iconHtml}<span>${escHtml(tab.label)}</span>${tab.stale ? ` <span class="tab-stale-pill">Cached</span>` : ""}`;
      btn.addEventListener("click", () => {
        if (activeTabId === tab.id) return;
        selectTab(tab.id);
      });
      bar.appendChild(btn);
    });
  }

  // -------------------------------------------------------------------------
  // Report Generation (PDF via window.print, HTML download, PNG download)
  // -------------------------------------------------------------------------

  function renderChartToDataUrl(chartConfig) {
    if (typeof window.Chart !== "function") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 340;
    canvas.style.position = "fixed";
    canvas.style.left = "-9999px";
    document.body.appendChild(canvas);

    const cloned = JSON.parse(JSON.stringify(chartConfig));
    cloned.options = cloned.options || {};
    cloned.options.animation = false;
    cloned.options.responsive = false;

    const tempChart = new window.Chart(canvas.getContext("2d"), cloned);
    const dataUrl = tempChart.toBase64Image("image/png", 1.0);
    tempChart.destroy();
    canvas.remove();
    return dataUrl;
  }

  function reportKpi(label, val, opts = {}) {
    const hasMeta = Boolean(opts.sourceLabel || opts.isManual || opts.isSample || opts.updatedAt);
    const metaHtml = hasMeta
      ? `<div class="kpi-provenance" style="margin-top:4px;">${sourceBadge(opts)}${updatedLine(opts.updatedAt || "", Boolean(opts.isManual), Boolean(opts.isSample))}</div>`
      : "";
    return `<div class="report-kpi"><div class="report-kpi-label">${escHtml(label)}</div><div class="report-kpi-val">${escHtml(val)}</div>${metaHtml}</div>`;
  }

  function reportSectionMeta(opts = {}) {
    const timeLabel = opts.isSample ? "Sample loaded" : opts.isManual ? "Last uploaded" : "Last refreshed";
    const timeText = opts.updatedAt ? `<span>${timeLabel}: <strong>${escHtml(fmtDate(opts.updatedAt))}</strong></span>` : "";
    return `<div class="report-section-meta">${sourceBadge(opts)}${timeText}</div>`;
  }

  function openReportView() {
    if (!dashboardData) return;
    const doc = document.getElementById("report-document");
    const sources = dashboardData.sources || {};
    const overall = dashboardData.overall;
    const nowStr = new Date().toLocaleDateString("en-IN", { dateStyle: "long" });
    const scopeParts = [];
    if (["youtube", "instagram", "linkedin"].some((k) => sources[k])) scopeParts.push("social media");
    if (sources.google_reviews) scopeParts.push("Google Reviews");
    if (sources.seo) scopeParts.push("website SEO health");
    if (sources.performance) scopeParts.push("web performance");
    const ga4Store = loadStoredCsv(LS_GA4);
    const gscStore = loadStoredCsv(LS_GSC);
    const rpStored = loadStoredCsv(LS_RAZORPAY);
    const fdCamp = loadStoredCsv(LS_FD_CAMPAIGNS);
    const fdSub = loadStoredCsv(LS_FD_SUBSCRIBERS);
    const anySampleInReport =
      isStoreSample(ga4Store) ||
      isStoreSample(gscStore) ||
      Boolean(rpStored && rpStored.isSample) ||
      Boolean(fdCamp && fdCamp.isSample) ||
      Boolean(fdSub && fdSub.isSample);
    const scopeSummary = scopeParts.length
      ? `Communication analytics report across ${scopeParts.join(", ")}, plus any uploaded manual or sample CSV exports.`
      : "Summary of publicly available and uploaded analytics.";

    let html = `
      <section class="report-cover page-break">
        <img src="assets/cws-logo.jpg" alt="Centre for Wildlife Studies logo" style="width:76px;height:76px;object-fit:contain;border-radius:10px;border:1px solid #dfd6c5;background:#fff;padding:4px;" />
        <p style="text-transform:uppercase;letter-spacing:0.1em;font-size:12px;color:#b85d3b;font-weight:700;margin:10px 0 0;">
          Centre for Wildlife Studies · Bengaluru
        </p>
        <h1>Communication Dashboard Report</h1>
        <p style="font-size:15px;color:#58655c;max-width:560px;">
          ${escHtml(scopeSummary)}
        </p>
        <div class="report-meta">
          <div><strong>Report generated:</strong> ${escHtml(nowStr)}</div>
          <div><strong>Automated data last refreshed:</strong> ${escHtml(fmtDate(dashboardData.last_refreshed))}</div>
          <div><strong>Data scope:</strong> Automated public APIs/crawls + in-browser CSV uploads${anySampleInReport ? " (includes clearly labelled Sample previews)" : ""}</div>
        </div>
      </section>
    `;

    // Overall section
    if (overall) {
      const ovMonthly = dashboardData.overall_monthly;
      const ovMeta = { sourceLabel: "Social Platforms", updatedAt: dashboardData.last_refreshed };
      const grMeta = {
        sourceLabel: "Google Places",
        updatedAt: (sources.google_reviews && sources.google_reviews.collected_at) || dashboardData.last_refreshed,
      };
      const kpis = [];
      if (hasVal(overall.combined_followers)) kpis.push(reportKpi("Combined Followers (not unique audience)", fmtInt(overall.combined_followers), ovMeta));
      if (hasVal(overall.total_published_posts)) kpis.push(reportKpi("Total Published Posts", fmtInt(overall.total_published_posts), ovMeta));
      if (hasVal(overall.total_interactions)) kpis.push(reportKpi("Recent Interactions (Last 10/plat)", fmtInt(overall.total_interactions), ovMeta));
      if (ovMonthly && hasVal(ovMonthly.total_interactions)) kpis.push(reportKpi(`Monthly Interactions (${dashboardData.current_month_label || "Current Month"})`, fmtInt(ovMonthly.total_interactions), ovMeta));
      if (hasVal(overall.total_views)) kpis.push(reportKpi("Recent Video Views", fmtInt(overall.total_views), ovMeta));
      if (hasVal(overall.avg_engagement_rate)) kpis.push(reportKpi("Avg Engagement Rate", `${fmtNum(overall.avg_engagement_rate, 2)}%`, ovMeta));
      if (overall.google_reviews_summary && hasVal(overall.google_reviews_summary.rating)) {
        kpis.push(reportKpi("Google Rating", `${fmtNum(overall.google_reviews_summary.rating, 1)} / 5 (${fmtInt(overall.google_reviews_summary.total_reviews || 0)} reviews)`, grMeta));
      }

      const overallCharts = buildOverallChartConfigs(overall, true)
        .map((c) => {
          const url = renderChartToDataUrl(c.config);
          return url ? `<div><p style="font-size:12px;font-weight:600;margin:0 0 6px;">${escHtml(c.title)}</p><img class="report-chart-img" src="${url}" alt="${escHtml(c.title)}" /></div>` : "";
        })
        .filter(Boolean);

      html += `
        <section class="report-section page-break">
          <h2>Executive Summary (Overall)</h2>
          ${reportSectionMeta(ovMeta)}
          <div class="report-kpi-grid">${kpis.join("")}</div>
          ${overallCharts.length ? `<div class="report-charts-row">${overallCharts.join("")}</div>` : ""}
        </section>
      `;
    }

    // Per social platform
    for (const key of ["youtube", "instagram", "linkedin"]) {
      const p = sources[key];
      if (!p) continue;
      const pSource =
        key === "youtube"
          ? p.source_mode === "public_rss"
            ? "YouTube RSS"
            : "YouTube API"
          : key === "instagram"
          ? "Instagram Public"
          : "LinkedIn Public";
      const pMeta = { sourceLabel: pSource, updatedAt: p.collected_at || dashboardData.last_refreshed };
      const kpis = [];
      if (hasVal(p.followers)) kpis.push(reportKpi(key === "youtube" ? "Subscribers" : "Followers", fmtInt(p.followers), pMeta));
      if (hasVal(p.following)) kpis.push(reportKpi("Following", fmtInt(p.following), pMeta));
      if (hasVal(p.total_posts)) kpis.push(reportKpi("Published Posts", fmtInt(p.total_posts), pMeta));
      if (hasVal(p.engagement_rate)) kpis.push(reportKpi("Engagement Rate", `${fmtNum(p.engagement_rate, 2)}%`, pMeta));
      if (hasVal(p.posting_frequency)) kpis.push(reportKpi("Posting Frequency", `${fmtNum(p.posting_frequency, 1)} / wk`, pMeta));
      if (hasVal(p.total_interactions)) kpis.push(reportKpi("Recent Interactions (Last 10)", fmtInt(p.total_interactions), pMeta));
      if (p.monthly && hasVal(p.monthly.recent_posts_count)) kpis.push(reportKpi(`Posts in ${p.monthly.month_label || "Month"}`, fmtInt(p.monthly.recent_posts_count), pMeta));
      if (p.monthly && hasVal(p.monthly.total_interactions)) kpis.push(reportKpi(`Interactions (${p.monthly.month_label || "Month"})`, fmtInt(p.monthly.total_interactions), pMeta));
      if (hasVal(p.total_views)) kpis.push(reportKpi("Recent Video Views", fmtInt(p.total_views), pMeta));
      if (hasVal(p.follower_growth)) kpis.push(reportKpi("Follower Growth", `${p.follower_growth > 0 ? "+" : ""}${fmtInt(p.follower_growth)}`, pMeta));

      const charts = buildPlatformChartsConfigs(key, p, true)
        .map((c) => {
          const url = renderChartToDataUrl(c.config);
          return url ? `<div><p style="font-size:12px;font-weight:600;margin:0 0 6px;">${escHtml(c.title)}</p><img class="report-chart-img" src="${url}" alt="${escHtml(c.title)}" /></div>` : "";
        })
        .filter(Boolean);

      html += `
        <section class="report-section page-break">
          <h2>${escHtml(p.label || key)}</h2>
          ${reportSectionMeta(pMeta)}
          <div class="report-kpi-grid">${kpis.join("")}</div>
          ${charts.length ? `<div class="report-charts-row">${charts.join("")}</div>` : ""}
          ${p.best_post ? `<p style="font-size:13px;"><strong>Best-performing post:</strong> ${escHtml(p.best_post.title)} (${hasVal(p.best_post.interactions) ? `${fmtInt(p.best_post.interactions)} interactions` : `${fmtInt(p.best_post.views)} views`})</p>` : ""}
          ${p.lowest_post ? `<p style="font-size:13px;"><strong>Lowest-performing post:</strong> ${escHtml(p.lowest_post.title)} (${hasVal(p.lowest_post.interactions) ? `${fmtInt(p.lowest_post.interactions)} interactions` : `${fmtInt(p.lowest_post.views)} views`})</p>` : ""}
        </section>
      `;
    }

    // Google Reviews Section
    if (sources.google_reviews) {
      const gr = sources.google_reviews;
      const grMeta = { sourceLabel: "Google Places", updatedAt: gr.collected_at || dashboardData.last_refreshed };
      const gk = [];
      if (hasVal(gr.rating)) gk.push(reportKpi("Overall Rating", `${fmtNum(gr.rating, 1)} / 5.0`, grMeta));
      if (hasVal(gr.total_reviews)) gk.push(reportKpi("Total Reviews", fmtInt(gr.total_reviews), grMeta));
      if (hasVal(gr.review_count_growth)) gk.push(reportKpi("Review Count Growth", `${gr.review_count_growth > 0 ? "+" : ""}${fmtInt(gr.review_count_growth)}`, grMeta));
      if (hasVal(gr.rating_trend)) gk.push(reportKpi("Rating Trend", `${gr.rating_trend > 0 ? "+" : ""}${fmtNum(gr.rating_trend, 2)}`, grMeta));

      let grChartImg = "";
      if (Array.isArray(gr.history_series) && gr.history_series.length >= 2) {
        const pal = paletteColors(true);
        const url = renderChartToDataUrl({
          type: "line",
          data: {
            labels: gr.history_series.map((s) => s.date),
            datasets: [
              { label: "Rating", data: gr.history_series.map((s) => s.rating), borderColor: pal.terracotta, yAxisID: "yRating" },
              { label: "Total Reviews", data: gr.history_series.map((s) => s.total_reviews), borderColor: pal.forest, yAxisID: "yCount" },
            ],
          },
          options: {
            scales: {
              yRating: { type: "linear", position: "left", min: 1, max: 5 },
              yCount: { type: "linear", position: "right", grid: { display: false } },
            },
          },
        });
        if (url) grChartImg = `<div class="report-charts-row"><div><p style="font-size:12px;font-weight:600;margin:0 0 6px;">Rating &amp; Review Trend</p><img class="report-chart-img" src="${url}" alt="Google Reviews Trend" /></div></div>`;
      }

      html += `
        <section class="report-section page-break">
          <h2>Google Reviews</h2>
          ${reportSectionMeta(grMeta)}
          <div class="report-kpi-grid">${gk.join("")}</div>
          ${grChartImg}
        </section>
      `;
    }

    // Media Mentions Section
    if (sources.media_mentions) {
      const mm = sources.media_mentions;
      const mmMeta = { sourceLabel: "Google News RSS", updatedAt: mm.collected_at || dashboardData.last_refreshed };
      const mk = [];
      if (hasVal(mm.total_mentions_found)) mk.push(reportKpi("Total Mentions Found", fmtInt(mm.total_mentions_found), mmMeta));
      if (hasVal(mm.current_month_mentions)) mk.push(reportKpi("Mentions This Month", fmtInt(mm.current_month_mentions), mmMeta));
      if (hasVal(mm.unique_publishers_count)) mk.push(reportKpi("Unique Publications", fmtInt(mm.unique_publishers_count), mmMeta));
      html += `<section class="report-section page-break"><h2>Press &amp; Media Mentions</h2>${reportSectionMeta(mmMeta)}<div class="report-kpi-grid">${mk.join("")}</div></section>`;
    }

    // SEO Section
    if (sources.seo) {
      const seoMeta = { sourceLabel: "Website SEO", updatedAt: sources.seo.collected_at || dashboardData.last_refreshed };
      const checks = buildSeoChecksList(sources.seo);
      html += `
        <section class="report-section page-break">
          <h2>Website SEO Audit (cwsindia.org)</h2>
          ${reportSectionMeta(seoMeta)}
          ${hasVal(sources.seo.lighthouse_seo_score) ? `<p><strong>Lighthouse SEO Score:</strong> ${Math.round(sources.seo.lighthouse_seo_score)} / 100 ${sourceBadge({ sourceLabel: "PageSpeed Insights", updatedAt: (sources.performance && sources.performance.collected_at) || seoMeta.updatedAt })}</p>` : ""}
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
            <thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #dfd6c5;">Check</th><th style="text-align:left;padding:6px;border-bottom:1px solid #dfd6c5;">Result</th><th style="text-align:left;padding:6px;border-bottom:1px solid #dfd6c5;">Status</th></tr></thead>
            <tbody>
              ${checks
                .map(
                  (c) => `<tr>
                    <td style="padding:6px;border-bottom:1px solid #eee;">${escHtml(c.label)}</td>
                    <td style="padding:6px;border-bottom:1px solid #eee;">${escHtml(c.value)}</td>
                    <td style="padding:6px;border-bottom:1px solid #eee;"><strong>${escHtml(c.statusLabel)}</strong></td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </section>
      `;
    }

    // Performance Section
    if (sources.performance) {
      const perf = sources.performance;
      const perfMeta = { sourceLabel: "PageSpeed Insights", updatedAt: perf.collected_at || dashboardData.last_refreshed };
      const pk = [];
      if (hasVal(perf.mobile_performance_score)) pk.push(reportKpi("Mobile Performance", `${Math.round(perf.mobile_performance_score)} / 100`, perfMeta));
      if (hasVal(perf.desktop_performance_score)) pk.push(reportKpi("Desktop Performance", `${Math.round(perf.desktop_performance_score)} / 100`, perfMeta));
      if (hasVal(perf.lighthouse_accessibility_score)) pk.push(reportKpi("Accessibility", `${Math.round(perf.lighthouse_accessibility_score)} / 100`, perfMeta));
      if (hasVal(perf.lighthouse_best_practices_score)) pk.push(reportKpi("Best Practices", `${Math.round(perf.lighthouse_best_practices_score)} / 100`, perfMeta));
      if (hasVal(perf.fcp_ms)) pk.push(reportKpi("FCP", fmtMs(perf.fcp_ms), perfMeta));
      if (hasVal(perf.lcp_ms)) pk.push(reportKpi("LCP", fmtMs(perf.lcp_ms), perfMeta));
      if (hasVal(perf.cls)) pk.push(reportKpi("CLS", fmtNum(perf.cls, 3), perfMeta));
      if (hasVal(perf.inp_ms)) pk.push(reportKpi("INP", fmtMs(perf.inp_ms), perfMeta));
      if (hasVal(perf.tbt_ms)) pk.push(reportKpi("TBT", fmtMs(perf.tbt_ms), perfMeta));
      if (hasVal(perf.ttfb_ms)) pk.push(reportKpi("TTFB", fmtMs(perf.ttfb_ms), perfMeta));
      if (hasVal(perf.total_page_size_bytes)) pk.push(reportKpi("Total Page Size", fmtBytes(perf.total_page_size_bytes), perfMeta));
      if (hasVal(perf.total_http_requests)) pk.push(reportKpi("HTTP Requests", fmtInt(perf.total_http_requests), perfMeta));

      html += `
        <section class="report-section">
          <h2>Website Performance (cwsindia.org)</h2>
          ${reportSectionMeta(perfMeta)}
          <div class="report-kpi-grid">${pk.join("")}</div>
        </section>
      `;
    }

    // Optional Google Analytics (GA4) Manual / Sample CSV Section
    const ga4Sum = analyzeGa4Store(ga4Store);
    if (ga4Sum && ga4Sum.headline) {
      const ga4Sample = isStoreSample(ga4Store);
      const ga4Meta = { sourceLabel: "GA4 CSV", isManual: true, isSample: ga4Sample, updatedAt: latestUploadedAt(ga4Store) };
      const ak = [];
      const h = ga4Sum.headline;
      if (hasVal(h.total_users)) ak.push(reportKpi("Website Users", fmtInt(h.total_users), ga4Meta));
      if (hasVal(h.total_sessions)) ak.push(reportKpi("Sessions", fmtInt(h.total_sessions), ga4Meta));
      if (hasVal(h.engagement_rate)) ak.push(reportKpi("Engagement Rate", `${fmtNum(h.engagement_rate, 1)}%`, ga4Meta));
      if (hasVal(h.total_views)) ak.push(reportKpi("Pageviews", fmtInt(h.total_views), ga4Meta));
      html += `<section class="report-section page-break"><h2>Google Analytics (GA4) — ${ga4Sample ? "Sample Preview" : "Manual Upload"}</h2>${reportSectionMeta(ga4Meta)}${ga4Sample ? renderSampleBanner("Google Analytics (GA4)") : ""}<div class="report-kpi-grid">${ak.join("")}</div></section>`;
    }

    // Optional Google Search Console Manual / Sample CSV Section
    const gscSum = analyzeGscStore(gscStore);
    if (gscSum && gscSum.headline) {
      const gscSample = isStoreSample(gscStore);
      const gscMeta = { sourceLabel: "Search Console CSV", isManual: true, isSample: gscSample, updatedAt: latestUploadedAt(gscStore) };
      const gk = [];
      const h = gscSum.headline;
      if (hasVal(h.total_clicks)) gk.push(reportKpi("Search Clicks", fmtInt(h.total_clicks), gscMeta));
      if (hasVal(h.total_impressions)) gk.push(reportKpi("Impressions", fmtInt(h.total_impressions), gscMeta));
      if (hasVal(h.avg_ctr)) gk.push(reportKpi("Avg CTR", `${fmtNum(h.avg_ctr, 2)}%`, gscMeta));
      if (hasVal(h.avg_position)) gk.push(reportKpi("Avg Position", fmtNum(h.avg_position, 1), gscMeta));
      html += `<section class="report-section page-break"><h2>Google Search Console — ${gscSample ? "Sample Preview" : "Manual Upload"}</h2>${reportSectionMeta(gscMeta)}${gscSample ? renderSampleBanner("Search Console") : ""}<div class="report-kpi-grid">${gk.join("")}</div></section>`;
    }

    // Optional Razorpay Manual / Sample CSV Section
    const rpSum = rpStored ? (rpStored.inPaise ? rpStored.summaryPaise : rpStored.summaryRupees) : null;
    if (rpSum) {
      const rpSample = Boolean(rpStored && rpStored.isSample);
      const rpMeta = { sourceLabel: "Razorpay CSV", isManual: true, isSample: rpSample, updatedAt: (rpStored && rpStored.uploadedAt) || "" };
      const rk = [];
      if (hasVal(rpSum.gross_amount)) rk.push(reportKpi("Gross Donations", fmtInr(rpSum.gross_amount), rpMeta));
      if (hasVal(rpSum.net_amount)) rk.push(reportKpi("Net Amount", fmtInr(rpSum.net_amount), rpMeta));
      if (hasVal(rpSum.success_count)) rk.push(reportKpi("Successful Payments", fmtInt(rpSum.success_count), rpMeta));
      if (hasVal(rpSum.avg_donation)) rk.push(reportKpi("Average Donation", fmtInr(rpSum.avg_donation), rpMeta));
      if (hasVal(rpSum.success_rate)) rk.push(reportKpi("Success Rate", `${fmtNum(rpSum.success_rate, 1)}%`, rpMeta));
      if (hasVal(rpSum.unique_donors)) rk.push(reportKpi("Unique Donors", fmtInt(rpSum.unique_donors), rpMeta));
      html += `<section class="report-section page-break"><h2>Razorpay Donations — ${rpSample ? "Sample Preview (No PII)" : "Manual Upload (No PII)"}</h2>${reportSectionMeta(rpMeta)}${rpSample ? renderSampleBanner("Razorpay") : ""}<div class="report-kpi-grid">${rk.join("")}</div></section>`;
    }

    // Optional Flodesk Manual / Sample CSV Section
    const fdCampSum = fdCamp ? fdCamp.summary : null;
    const fdSubSum = fdSub ? fdSub.summary : null;
    if (fdCampSum || fdSubSum) {
      const fdCampSample = Boolean(fdCamp && fdCamp.isSample);
      const fdSubSample = Boolean(fdSub && fdSub.isSample);
      const fdAnySample = fdCampSample || fdSubSample;
      const fdCampMeta = { sourceLabel: "Flodesk Campaigns CSV", isManual: true, isSample: fdCampSample, updatedAt: (fdCamp && fdCamp.uploadedAt) || "" };
      const fdSubMeta = { sourceLabel: "Flodesk Subscribers CSV", isManual: true, isSample: fdSubSample, updatedAt: (fdSub && fdSub.uploadedAt) || "" };
      const fdLatest = [(fdCamp && fdCamp.uploadedAt) || "", (fdSub && fdSub.uploadedAt) || ""].filter(Boolean).sort().pop() || "";
      const fk = [];
      if (fdCampSum) {
        fk.push(reportKpi("Email Campaigns", fmtInt(fdCampSum.campaigns_count), fdCampMeta));
        if (hasVal(fdCampSum.total_sent)) fk.push(reportKpi("Emails Sent", fmtInt(fdCampSum.total_sent), fdCampMeta));
        if (hasVal(fdCampSum.avg_open_rate)) fk.push(reportKpi("Avg Open Rate", `${fmtNum(fdCampSum.avg_open_rate, 1)}%`, fdCampMeta));
        if (hasVal(fdCampSum.avg_click_rate)) fk.push(reportKpi("Avg Click Rate", `${fmtNum(fdCampSum.avg_click_rate, 1)}%`, fdCampMeta));
      }
      if (fdSubSum) {
        fk.push(reportKpi("Total Subscribers", fmtInt(fdSubSum.total_subscribers), fdSubMeta));
        if (hasVal(fdSubSum.active_subscribers)) fk.push(reportKpi("Active Subscribers", fmtInt(fdSubSum.active_subscribers), fdSubMeta));
      }
      html += `<section class="report-section"><h2>Flodesk Email &amp; Audience — ${fdAnySample ? "Sample Preview (No PII)" : "Manual Upload (No PII)"}</h2>${reportSectionMeta({ sourceLabel: "Flodesk CSV", isManual: true, isSample: fdAnySample, updatedAt: fdLatest })}${fdAnySample ? renderSampleBanner("Flodesk") : ""}<div class="report-kpi-grid">${fk.join("")}</div></section>`;
    }

    doc.innerHTML = html;
    document.getElementById("dashboard-shell").hidden = true;
    const reportShell = document.getElementById("report-shell");
    reportShell.hidden = false;
    reportShell.setAttribute("aria-hidden", "false");
    window.scrollTo(0, 0);
  }

  function closeReportView() {
    const reportShell = document.getElementById("report-shell");
    reportShell.hidden = true;
    reportShell.setAttribute("aria-hidden", "true");
    document.getElementById("dashboard-shell").hidden = false;
  }

  function downloadHtmlReport() {
    const content = document.getElementById("report-document").innerHTML;
    const standalone = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>CWS Communication Dashboard Report</title><style>body{font-family:system-ui,-apple-system,sans-serif;color:#1c2620;background:#fff;margin:28px auto;max-width:880px;line-height:1.5;}h1,h2{font-family:Georgia,serif;color:#1f4e3d;}.report-kpi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0;}.report-kpi{border:1px solid #dfd6c5;border-radius:8px;padding:10px;background:#faf7f2;}.report-kpi-label{font-size:12px;color:#58655c;}.report-kpi-val{font-family:Georgia,serif;font-size:1.2rem;font-weight:700;}.report-charts-row{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;}.report-chart-img{max-width:100%;border:1px solid #dfd6c5;border-radius:8px;}.page-break{page-break-after:always;margin-bottom:28px;padding-bottom:18px;border-bottom:1px solid #dfd6c5;}</style></head><body>${content}</body></html>`;
    const blob = new Blob([standalone], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cws-analytics-report-${dashboardData.collection_date_ist || "latest"}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function downloadPngReport() {
    if (typeof window.html2canvas !== "function") {
      window.print();
      return;
    }
    const target = document.getElementById("report-document");
    const canvas = await window.html2canvas(target, { scale: 2, backgroundColor: "#ffffff" });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `cws-analytics-report-${dashboardData.collection_date_ist || "latest"}.png`;
    a.click();
  }

  // -------------------------------------------------------------------------
  // Theme & Bootstrap
  // -------------------------------------------------------------------------

  function initTheme() {
    const saved = localStorage.getItem("cws_theme") || "light";
    document.documentElement.setAttribute("data-theme", saved);
    updateThemeButton(saved);
    document.getElementById("theme-toggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("cws_theme", next);
      updateThemeButton(next);
      if (dashboardData) renderActiveTab();
    });
  }

  function updateThemeButton(theme) {
    const label = document.getElementById("theme-toggle-label");
    if (label) label.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  async function init() {
    // Purge legacy v1 localStorage keys that could hold unstripped CSV rows
    ["cws_razorpay_csv_v1", "cws_flodesk_campaigns_v1", "cws_flodesk_subscribers_v1", "cws_gsc_csv_v1"].forEach((k) => {
      try { localStorage.removeItem(k); } catch (_) {}
    });
    initTheme();
    bindTooltipEvents();

    document.getElementById("generate-report-btn").addEventListener("click", openReportView);
    document.getElementById("close-report-btn").addEventListener("click", closeReportView);
    document.getElementById("export-pdf-btn").addEventListener("click", () => window.print());
    document.getElementById("export-html-btn").addEventListener("click", downloadHtmlReport);
    document.getElementById("export-png-btn").addEventListener("click", downloadPngReport);

    const loadingEl = document.getElementById("loading-state");
    const errorEl = document.getElementById("error-state");

    try {
      const [resp, histResp] = await Promise.all([
        fetch("./data.json", { cache: "no-store" }),
        fetch("./history.json", { cache: "no-store" }).catch(() => null),
      ]);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      dashboardData = await resp.json();
      if (histResp && histResp.ok) {
        historyData = await histResp.json().catch(() => null);
      }
      selectedMonth = dashboardData.current_month || null;
      loadingEl.hidden = true;

      if (dashboardData.last_refreshed) {
        document.getElementById("last-refreshed-value").textContent = fmtDate(dashboardData.last_refreshed);
        document.getElementById("last-refreshed-wrap").hidden = false;
      }

      const tabs = getAvailableTabs(dashboardData);
      if (tabs.length === 0) {
        errorEl.hidden = false;
        return;
      }

      document.getElementById("generate-report-btn").hidden = false;
      activeTabId = tabs[0].id;
      renderTabs(tabs);
      renderActiveTab();
    } catch (err) {
      loadingEl.hidden = true;
      errorEl.hidden = false;
      document.getElementById("error-message").textContent =
        `Could not load docs/data.json (${err.message}). Run collect.py or trigger the GitHub Action first.`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
