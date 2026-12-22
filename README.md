<p align="center">
  <img src="assets/logo.png" alt="AlterLab Logo" width="120" />
</p>

<h1 align="center">n8n-nodes-alterlab</h1>

<p align="center">
  <strong>Web scraping node for n8n with reliable data retrieval, JavaScript rendering, and structured data extraction.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/n8n-nodes-alterlab"><img src="https://img.shields.io/npm/v/n8n-nodes-alterlab.svg" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/n8n-nodes-alterlab"><img src="https://img.shields.io/npm/dm/n8n-nodes-alterlab.svg" alt="npm downloads" /></a>
  <a href="https://github.com/RapierCraft/n8n-nodes-alterlab/actions/workflows/ci.yml"><img src="https://github.com/RapierCraft/n8n-nodes-alterlab/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/RapierCraft/n8n-nodes-alterlab/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/n8n-nodes-alterlab.svg" alt="license" /></a>
</p>

<p align="center">
  <a href="https://alterlab.io/signup?callbackUrl=%2Fdashboard%2Fkeys&utm_source=n8n&utm_medium=integration&utm_campaign=readme_top"><strong>Get Started Free →</strong></a> &nbsp; $1 free balance on signup — up to 5,000 scrapes.
</p>

---

<p align="center">
  <img src="assets/hero-banner.png" alt="AlterLab web scraping platform — scrape any website from n8n workflows" width="700" />
</p>

## Why Use AlterLab Instead of the HTTP Request Node?

The n8n HTTP Request node works for simple APIs but fails on real-world websites. It cannot bypass Cloudflare, DataDome, PerimeterX, or Akamai. It cannot render JavaScript. It cannot solve CAPTCHAs.

AlterLab replaces chains of Browserless, proxy rotators, and custom retry logic with **one node**:

| Capability | HTTP Request Node | AlterLab Node |
|---|---|---|
| Anti-bot bypass (Cloudflare, DataDome, Akamai) | No | Yes — automatic |
| JavaScript rendering (React, Angular, Vue SPAs) | No | Yes — full Chromium |
| Structured data extraction (JSON, Schema.org) | No | Yes — built-in profiles |
| Smart tier escalation (cheapest method first) | N/A | Yes |
| Residential proxy rotation | No | Yes — 195+ countries |
| Screenshot and PDF capture | No | Yes |
| OCR text extraction from images | No | Yes |

## How Does AlterLab Web Scraping Work?

AlterLab uses a multi-tier scraping architecture that automatically selects the cheapest method capable of fetching each URL:

1. **Direct fetch** ($0.0002/req): static pages, blogs, docs, news
2. **Full HTTP client** ($0.0003/req): modern sites and JSON endpoints
3. **Managed sessions** ($0.002/req): cookies, redirects and retries handled for you
4. **Light JavaScript rendering** ($0.0025/req): pages that need some JavaScript
5. **Full browser rendering** ($0.004/req): JavaScript-heavy single-page apps

Auto mode starts at the cheapest tier and escalates only when needed. Each request is billed at the tier that returned the page, so **$1 buys from 5,000 direct fetches down to 250 full browser renders**.

<p align="center">
  <img src="assets/platform-dashboard.png" alt="AlterLab Cortex — intelligent web scraping platform" width="650" />
</p>

## Installation

### Install from n8n UI

In your n8n instance: **Settings → Community Nodes → Install → `n8n-nodes-alterlab`**

### Install via CLI

```bash
npm install n8n-nodes-alterlab
```

### Connect Your Account

**Option A — Sign in with AlterLab (OAuth2, recommended: no key to copy):**
1. Add an AlterLab node and choose **Create New → AlterLab OAuth2 API**
2. Click **Connect**, sign in (or create a free account in the same window) and approve access

The node needs four permissions: `scrape`, `account:read` (credential test), `billing:read` (Get Balance) and `sessions` (Session operations). n8n 2.49 and newer asks for exactly these. Older n8n versions ask for every permission AlterLab offers, including creating an API key and controlling Hands; to avoid that, use the manual registration below or an API key. If you connected before 0.15.6 with a manually registered client, register a new one with the scopes below and reconnect.

**Option B — API key (works everywhere, including plain-HTTP n8n):**
1. [Sign up free](https://alterlab.io/signup?callbackUrl=%2Fdashboard%2Fkeys&utm_source=n8n&utm_medium=integration&utm_campaign=readme_setup) and copy your API key
2. In n8n: **Credentials → New → AlterLab API** → paste key

That is the whole setup on n8n Cloud and on self-hosted n8n. The credential uses OAuth 2.0 **Authorization Code with PKCE** and **Dynamic Client Registration** (RFC 7591): n8n discovers AlterLab's endpoints from `https://api.alterlab.io/.well-known/oauth-authorization-server`, registers itself for *its own* callback URL and gets a public client ID. No client secret exists, so nothing secret ships in this package and no per-instance allowlist is needed.

Requirements:
- n8n 2.10 or newer (verified on 2.10.2), which has dynamic client registration built into its OAuth2 credential. Older n8n: use Option B or the manual registration below.
- Your n8n must be served over **HTTPS** (`WEBHOOK_URL` / `N8N_EDITOR_BASE_URL`), or on `http://localhost` for a local n8n. A plain `http://` callback on any other host is rejected.
- Access tokens are short lived (1 hour) and n8n refreshes them automatically with the refresh token; reconnect only if you revoke access in AlterLab.

#### Manual client registration (if you cannot use dynamic registration)

In the credential, switch **Register Client Automatically** off (n8n 2.49 and newer: choose the custom OAuth app setup mode at the top of the window), then register your n8n callback once. Your callback is shown in the credential as **OAuth Redirect URL** (`https://<your-n8n>/rest/oauth2-credential/callback`):

```bash
curl -sS -X POST https://api.alterlab.io/api/v1/oauth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "client_name": "My n8n",
    "redirect_uris": ["https://n8n.example.com/rest/oauth2-credential/callback"],
    "token_endpoint_auth_method": "none",
    "grant_types": ["authorization_code", "refresh_token"],
    "scope": "scrape account:read billing:read sessions"
  }'
```

Paste the returned `client_id` into **Client ID** and leave **Client Secret** empty (public PKCE client). For a local n8n with an `http://localhost` callback, also send `"application_type": "native"`. Registration is limited to 5 requests per hour per IP address.

Register all four scopes: a token without one of them is refused (403) on the operations that need it.

> Do not put `https://api.alterlab.io/api/v1/oauth/authorize` into an *Authorization URL* field yourself: the AlterLab credential already sets the correct browser route (`https://alterlab.io/oauth/authorize`).

## Quick Start — Scrape a Page in 30 Seconds

1. Add the **AlterLab** node to any workflow
2. Enter a URL (e.g., `https://www.amazon.com/dp/B0BSHF7WHW`)
3. Run

The node returns markdown, structured JSON, raw HTML, and metadata in a flat JSON object — ready for the next node in your workflow:

```
{{ $json.markdown }}            → Clean markdown (best for LLMs and AI agents)
{{ $json.text }}                → Plain text
{{ $json.json }}                → Structured data (Schema.org, extracted fields)
{{ $json.html }}                → Raw HTML
{{ $json.title }}               → Page title
{{ $json.filteredContent }}     → Custom schema extraction results
{{ $json.billing.cost }}        → Amount charged from your balance
{{ $json.billing.tier }}        → Scraping method used (curl, http, stealth, etc.)
{{ $json.billing.suggestion }}  → Cost optimization tip
{{ $json.screenshotUrl }}       → Screenshot URL (if enabled)
{{ $json.pdfUrl }}              → PDF URL (if enabled)
```

## What Can You Scrape with AlterLab?

### E-Commerce Product Data (Amazon, Walmart, Shopify)

Scrape Amazon, Walmart, Target, Best Buy, Shopify stores, and any product page. The **Product** extraction profile returns structured JSON: product name, price, currency, rating, review count, availability, image URLs, and description.

### News Articles and Blog Content

Scrape news sites, blogs, and publications. The **Article** extraction profile returns: title, author, published date, body text as clean markdown, and featured image URL. Markdown output is optimized for LLM context windows.

### Job Board Listings (Indeed, LinkedIn, Glassdoor)

Scrape Indeed, LinkedIn job posts, Glassdoor, and company career pages. The **Job Posting** profile returns: job title, company, location, salary range, description, and requirements as structured JSON.

### Any Website with Custom Extraction

Define a JSON Schema for your exact output structure, or write a natural language extraction prompt like *"extract the price, title, and all review texts as an array"*. AlterLab maps page content to your schema automatically.

<p align="center">
  <img src="assets/api-terminal.png" alt="AlterLab API terminal — web scraping infrastructure for developers" width="400" />
</p>

## n8n Workflow Examples

### Price Monitoring Automation

```
Schedule → AlterLab (Product profile) → Compare to Google Sheet → IF price dropped → Slack notification
```

Monitor competitor prices daily. AlterLab handles anti-bot protection on e-commerce sites. Compare extracted prices against stored values and alert your team when prices change.

### AI-Powered Content Pipeline

```
Schedule → AlterLab (Article profile, Markdown output) → OpenAI Summarize → Notion Database
```

Scrape industry news sources, get clean markdown (not messy HTML), summarize with GPT-4, and store in your knowledge base. AlterLab's markdown output is token-efficient for LLM processing.

### Lead Generation from Job Boards

```
Schedule → AlterLab (Job Posting profile) → Filter by keywords → Airtable → Email notification
```

Monitor job boards for roles that match your product. Extract structured listings, filter for relevant titles, and push qualified leads to your CRM.

### Competitor Intelligence Dashboard

```
Schedule → AlterLab (Custom schema) → Compare to previous scrape → Google Sheets → Looker Studio
```

Scrape competitor pages weekly. Define a custom schema for the data points you care about (pricing, features, team size). Track changes over time in a dashboard.

### Real Estate Listing Monitor

```
Schedule → AlterLab (Custom schema) → IF new listing → Telegram notification
```

Monitor property listing sites for new entries matching your criteria. Extract price, location, square footage, and images. Get notified the moment a matching property appears.

## Pricing — Pay-As-You-Go Web Scraping

Pay per successful request from a prepaid balance. Current prices: [alterlab.io/pricing](https://alterlab.io/pricing?utm_source=n8n&utm_medium=integration&utm_campaign=readme_pricing) (machine readable: `https://alterlab.io/api/v1/pricing`).

### Base Scraping Costs

| Tier | Cost per Request | Use Case |
|---|---|---|
| Direct fetch | $0.0002 | Static pages, blogs, docs, news |
| Full HTTP client | $0.0003 | Modern sites, JSON endpoints |
| Managed sessions | $0.002 | Cookies, redirects and retries handled for you |
| Light JavaScript rendering | $0.0025 | Pages that need some JavaScript |
| Full browser rendering | $0.004 | JavaScript SPAs (React, Angular, Vue) |

### Optional Add-Ons

| Add-On | Extra Cost per Request | Description |
|---|---|---|
| Screenshot Capture | +$0.0002 | Full-page PNG screenshot |
| PDF Export | +$0.0004 | Rendered page as downloadable PDF |
| OCR Text Extraction | +$0.001 | Extract text from images on the page |
| Structured Extraction | +$0.001 | LLM extraction on a scraped page |
| Proxy routing on request | +$0.0002 | Route through a proxy (`use_proxy`) |
| Geo-targeting | +$0.00125 | Exit in a chosen country |

## Node Reference

### Input Parameters

| Parameter | Required | Default | Description |
|---|---|---|---|
| **URL** | Yes | — | The webpage URL to scrape |
| **Mode** | No | `auto` | Scraping mode: `auto`, `html`, `js`, `pdf`, `ocr` |

### Advanced Options

| Option | Description |
|---|---|
| **Extraction Profile** | Pre-built schemas: Product, Article, Job Posting, FAQ, Recipe, Event |
| **Extraction Prompt** | Natural language instructions for custom data extraction |
| **Extraction Schema** | JSON Schema definition for structured output |
| **Render JavaScript** | Enable full Chromium rendering for SPAs and dynamic content |
| **Screenshot** | Capture a full-page PNG screenshot |
| **PDF Export** | Generate a PDF of the rendered page |
| **OCR** | Extract text from images on the page |
| **Proxy** | Route through residential proxies with country targeting |
| **Cache** | Cache responses from 60 seconds to 24 hours |
| **Cost Controls** | Set maximum spend per request, force specific tiers, prefer cost or speed, and cap total escalation time (`time_budget`) |
| **Auto-Detect JavaScript** | `render_js=auto`: render only the pages that need a browser |
| **Block Images** | Skip image downloads during browser rendering to save proxy bandwidth |
| **Skip TLS Verification** | Default (verify, fall back on an invalid site certificate), skip, or always require |
| **Browser Actions** | Up to 20 click / fill / scroll / wait / evaluate / screenshot steps run after page load |
| **Sticky Session** | Reuse captured cookies (and best-effort exit IP) across separate scrapes |
| **Bring Your Own Proxy** | Route through your own proxy integration (`use_own_proxy`, `proxy_integration_id`) |
| **Force Refresh** | Bypass the cache for a single request |

### Additional Options (Scrape)

Content type, custom headers, geo-targeting (`location.country` / `location.language`), wait-for selector, content filtering, scroll control, PDF format, OCR language, webhook URL, sync policy, async submit (returns the job ID without polling), and inline embeddings.

### Resources and Operations

| Resource | Operations |
|---|---|
| **Account** | Get Balance (credits, tier, auto-recharge; works with an API key or OAuth2) |
| **Scrape** | Scrape, Estimate Cost |
| **Crawl** | Start (polls to completion), Get Status, Cancel, Resume, Export (JSON / JSONL / CSV, one item per page), List |
| **Search** | Unified web search with page content by default (opt out with Scrape Results off or an explicit DuckDuckGo, Google or Bing engine), safe search, concise or full content, and latency tier |
| **Map** | Discover URLs via sitemap and link crawling |
| **Extract** | LLM / algorithmic extraction on content you already have |
| **Batch** | Submit (with BYOS session and cloud export), List history |
| **Session** | Create, List, Get, Update, Delete, Validate, Refresh |

Scrape output also includes `jobId`, `finalUrl`, `cachedAt` / `expiresAt` / `staleCache`, `raw`, `warning` fields, `actionResults`, `embeddings`, `metadata`, and BYOP / BYOS billing details when the API returns them.

### Credential Test

The **Test** button calls `GET /api/v1/auth/identity`, which validates the API key or OAuth access token without spending credits.

## Frequently Asked Questions

### How does AlterLab bypass anti-bot protection like Cloudflare?

AlterLab uses a multi-tier system that automatically escalates scraping methods. It starts with a simple HTTP request. If the site blocks it, AlterLab retries with TLS fingerprint rotation, then browser impersonation, then a full headless Chromium browser — all transparently. You send a URL and get content back. The anti-bot bypass is fully automatic.

### Can AlterLab scrape JavaScript-heavy websites (React, Angular, Vue)?

Yes. Set the mode to `js` or enable "Render JavaScript" in the Advanced Options. AlterLab spins up a full headless Chromium browser, renders the page including all JavaScript, waits for dynamic content to load, then extracts content from the fully rendered DOM.

### How is AlterLab different from Apify, Browserless, or ScrapingBee?

AlterLab starts at $0.0002 per request and uses browser rendering only when a page requires it, so you pay for what each site needs.

### Can I scrape Amazon, Walmart, and other e-commerce sites?

Yes. AlterLab handles all major e-commerce anti-bot protection including Cloudflare, DataDome, PerimeterX, and Akamai. The Product extraction profile returns structured JSON with product name, price, rating, availability, and images — ready for price monitoring or catalog building.

### Does AlterLab work with n8n Cloud and self-hosted n8n?

Yes, both. Install via **Settings → Community Nodes** on n8n Cloud, or `npm install n8n-nodes-alterlab` for self-hosted. OAuth2 authentication works on both (see *Connect Your Account*: self-hosted n8n needs HTTPS, or `http://localhost` for a local n8n).

### Is there rate limiting?

Yes. Request and concurrency limits scale with your balance, see [pricing](https://alterlab.io/pricing?utm_source=n8n&utm_medium=integration&utm_campaign=readme_pricing).

### What output format is best for AI and LLM workflows?

Use markdown format (the default). It preserves document structure — headings, tables, lists, links — while being token-efficient. GPT-4, Claude, and other LLMs process markdown significantly better than raw HTML. AlterLab's markdown output is optimized for AI agent context windows.

### Can I use AlterLab for large-scale scraping (thousands of URLs)?

Yes. The n8n node processes input items in a loop, so you can feed it thousands of URLs from a spreadsheet, database query, or upstream node. Enable caching and cost controls to manage spend at scale. Async job polling handles long-running scrapes automatically.

## Contributing

```bash
git clone https://github.com/RapierCraft/n8n-nodes-alterlab.git
cd n8n-nodes-alterlab
npm install
npm run build
npm run lint
```

## CI/CD

This project uses GitHub Actions for automation:

- **CI** — Runs on every push and PR to `main`. Builds and type-checks across Node.js 18, 20, and 22. Verifies all dist output files are present.
- **Publish** — Automatically publishes to npm when a GitHub Release is created, using npm trusted publishing (OIDC) with provenance for supply-chain security. No long-lived npm token is stored in the repository.
- **Dependabot** — Automated weekly dependency updates for npm packages and GitHub Actions.

### Publishing

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC). The workflow requests `id-token: write` and runs `npm publish --provenance`; no `NPM_TOKEN` secret is required. The trusted publisher for this package must stay configured on npmjs.com.

## Support

- [API Documentation](https://docs.alterlab.io/api?utm_source=n8n&utm_medium=integration&utm_campaign=community_node)
- [Dashboard & Usage](https://alterlab.io/dashboard?utm_source=n8n&utm_medium=integration&utm_campaign=readme_support)
- [GitHub Issues](https://github.com/RapierCraft/n8n-nodes-alterlab/issues)
- [support@alterlab.io](mailto:support@alterlab.io)

## License

[MIT](LICENSE)
