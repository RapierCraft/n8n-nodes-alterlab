# Changelog

## [0.15.6] - 2026-12-22

- Fix: every sign-up, API key and billing link pointed at `app.alterlab.io`, which does not resolve. They now point at `alterlab.io`.
- OAuth2 ("Sign in with AlterLab") is listed first and explains that new users can sign up while connecting. API-key credentials and saved workflows are unchanged.
- The credential Test sends `X-AlterLab-Source`, like every other request.
- Clearer errors for a missing credential, an invalid key, an empty balance and a 403 refused before the API.
- README prices brought up to date.
- Fix: the OAuth2 credential requested only `scrape`, so with a manually registered client the credential test and Get Balance failed with 403, as did Session operations. It now requests `scrape account:read billing:read sessions`. Manually registered clients must be registered again with these scopes.
- n8n 2.49+ now asks consent for those four permissions only, not everything AlterLab offers.

## [0.15.5] - 2026-12-07

- Sync node fields with the AlterLab OpenAPI spec

## [0.15.4] - 2026-12-07

- Fix: the scrape node now reads the real async job envelope (`status`, nested `result`, `error`, `next_action`). Completed jobs return the flattened result immediately and failed, rejected, cancelled or expired jobs raise a typed error (message, next step, charged) instead of a false 120 s "timed out" error.
- Fix: 429 errors show `scope`, `limit` and `retry_after_seconds` instead of "[object Object]"; polling honours `Retry-After` on 429/503.

## [0.15.3] - 2026-11-23

- Sync node fields with the AlterLab OpenAPI spec

## [0.15.2] - 2026-11-13

- Pass n8n's community-node vetting ruleset (`@n8n/node-cli` / `eslint-plugin-n8n-nodes-base` / `@n8n/eslint-plugin-community-nodes`) so the node can be verified for n8n Cloud.
- Set `pairedItem` on every output item, use `sleep` from `n8n-workflow` for polling, throw errors outside catch blocks, and use `NodeConnectionTypes`.
- Alphabetize options and collections, add a "Whether" prefix to boolean descriptions, add themed light/dark icons and credential icons, mark the node `usableAsTool`.
- Add a "Default" option where a dropdown defaulted to an empty value; Limit fields in list operations now default to 50.
- Add the `@n8n/node-cli` ESLint config and make `npm run lint` run it.
- Drop the `anti-bot` keyword and description wording.

## [0.15.1] - 2026-11-10

- Sync node fields with the AlterLab OpenAPI spec

## [0.15.0] - 2026-11-07

- The Search resource now defaults to unified search with content (engine `auto`, scrape results on, concise agent preset, standard latency tier), matching the AlterLab API default since #39130.
- Opt out by turning Scrape Results off (unified result list only) or choosing an explicit engine (DuckDuckGo, Google, Bing: result list only unless Scrape Results is on).
- New Search Options: Concise Content and Content Latency. Scrape Formats and Extraction Schema are always available.

## [0.14.3] - 2026-11-04

- Sync node fields with the AlterLab OpenAPI spec

## [0.14.2] - 2026-11-04

- Sync node fields with the AlterLab OpenAPI spec

## [0.14.1] - 2026-11-03

- Sync node fields with the AlterLab OpenAPI spec

## 0.14.0

OAuth2 credential rebuilt for n8n 2.x and self-hosted instances (#46, support ticket ALT-80).

### Fixed
- The OAuth2 credential now overrides n8n's real `authUrl` property. It previously set `authorizationUrl`, which n8n ignores, so the inherited **Authorization URL** stayed visible and blank.
- Authorization goes to the browser route `https://alterlab.io/oauth/authorize` (a GET) instead of `https://app.alterlab.io/oauth/authorize` (which redirected to a pathless `http://alterlab.io`) or the POST-only API route (`{"detail":"Method Not Allowed"}`).
- Self-hosted callbacks no longer depend on a static server-side allowlist: the credential registers a public client for each n8n instance (Dynamic Client Registration) and uses PKCE (`grantType: pkce`, S256).
- The OAuth credential test calls `GET /api/v1/auth/identity`, which accepts OAuth bearer tokens.

### Security
- Removed the hardcoded OAuth client ID and client secret that were published in the package. The credential no longer contains any secret. If you connected with 0.12.x/0.13.0, reconnect after upgrading.

### Added
- **Account > Get Balance** operation (`GET /api/v1/billing/balance`): balance in microcents and USD, deposited/spent/granted totals, tier and auto-recharge settings. Works with an API key or OAuth2.
- Manual client registration path (`POST /api/v1/oauth/register`) documented in the README for n8n versions or setups that cannot use dynamic registration.
- `tests/oauth.test.js` (credential properties checked against a snapshot of n8n's inherited `oAuth2Api` fields) and `tests/e2e/oauth-local.e2e.js` (register, authorize with PKCE, token, refresh, revoke and bearer calls against a local AlterLab API).

### Changed
- README lists the API key first; the OAuth2 credential is no longer labelled "Recommended" in the node's credential picker. The API key credential is unchanged.

## 0.13.0

API parity sync against the current AlterLab API.

### Fixed
- Credential **Test** no longer always fails. It now calls `GET /api/v1/auth/identity` (accepts `X-API-Key` or an `sk_` bearer token, spends no credits) instead of the JWT-only `/api/v1/usage` (#326).
- Crawl `max_concurrency` is now sent at the top level of the request; previously it was nested under `advanced` where it could be ignored (#217).
- README no longer claims an `NPM_TOKEN` secret is required; publishing uses npm trusted publishing (OIDC) (#7).

### Added
- `X-AlterLab-Source: n8n-node/<version>` header on every API request, including polling (#55).
- Scrape: `block_images`, tri-state `skip_tls_verification`, `render_js=auto`, `include_iframes`, `flatten_shadow_dom`, `scroll_count`, browser `actions`, `session_headers`, BYOP (`use_own_proxy`, `proxy_integration_id`), sticky sessions, `force_refresh`, `cost_controls.time_budget`, `extraction_template`, `raw` format, content type, custom headers, `location`, `wait_for`, `filter_content`, `enable_scroll`, `pdf_format`, `ocr_language`, `webhook_url`, `sync_policy`, async submit, and inline `embeddings` (#217, #47, #285).
- Scrape output: `jobId`, `finalUrl`, `redirected`, `redirectChain`, `tierStatusCodes`, `cachedAt`, `expiresAt`, `staleCache`, `raw`, `metadata`, `responseHeaders`, warning fields, `contentTruncated`, `actionResults`, `embeddings`, `capturedCookies`, and BYOP / BYOS / method-surcharge billing details.
- Crawl: Resume, Export (JSON / JSONL / CSV parsed into one item per page) and List operations; sitemap path, per-path budget, priority, headers, extraction (auto / schema / profile / template), robots and subdomain controls, change tracking, webhooks, screenshot, wait-for, depth strategy, cost controls, output connectors, storage backend, cache and force refresh (#217, #47, #285).
- Search: `engine` (DuckDuckGo, Google, Bing) and `safe_search`; result scraping supports `json_v2`, `rag` and `content` formats.
- Extract: `content` and `raw` formats.
- Batch: List history operation, BYOS `session_id` and cloud `export` configuration.
