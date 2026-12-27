# Architecture Overview — Inky Pinky Tech

## 1. System Context & Clean Slice Topology
Inky Pinky Tech runs as a **.NET 10 Clean Slice Modular Monolith** fronted by a **Duende BFF + YARP** host serving a single **Vite React 19 SPA** (`Public Blog` + `/admin` CMS/CRM).

### Clean Slice Modules (2 Projects Each: `.PublicApi` + Internal Module)
1. **Publishing (`[publishing]`):** `Post`, `Page`, `Series`, `Tag`, `PostRevision`, `SlugRedirect`, `SiteSettings`, Scheduled Publish worker.
2. **Media (`[media]`):** `MediaAsset`, `FileUploadGuard` (magic bytes + XXE-off SVG sanitizer), Azure Blob / Azurite storage.
3. **Audience (`[audience]`):** `Subscriber` (double opt-in), `Segment`, `ContactInquiry`, confirmation/notification Outbox dispatch.
4. **Discovery (`[discovery]`):** Read-only SEO/Feed projections (`/sitemap.xml`, `/rss.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`), full-text search, related posts, BFF `<head>` metadata endpoint.
5. **Analytics (`[analytics]`):** Privacy-first beacon ingestion (`POST /api/v1/analytics/events`), daily SQL rollups via `SqlQuery<T>()`, CRM KPI views.

## 2. Public SEO & Social Card Injection Flow (Option A)
1. Browser or crawler (Googlebot, LinkedIn, X, Discord, AI crawler) requests `GET /posts/{slug}`.
2. **Duende BFF** detects a public content route and fetches compact SEO metadata (`Title`, `Description`, `CanonicalUrl`, `OgImageUrl`, `JsonLd`, `NoscriptHtmlSummary`) from the API / Redis `HybridCache` (`< 2 ms` on cache hit).
3. BFF injects the tags into cached `wwwroot/index.html` placeholders and streams the HTML response with `Cache-Control: public, max-age=60, stale-while-revalidate=300` (while `/admin/*` always returns `Cache-Control: no-store`).
4. React 19 hydrates cleanly on the client, enabling interactive learning widgets, `Ctrl+K` search, and instant TanStack Router navigation.

## 3. Runtime Failure Paths (Mandatory Degradation Matrix)
| Failure Scenario | Expected System Behavior |
|---|---|
| **Redis L2 unreachable** | `HybridCache` falls back to SQL Server 2025 for reads; BFF `<head>` injection degrades gracefully to base site metadata rather than `500`; RateLimiter fails safe per configured policy and alerts Azure Monitor. |
| **Unknown or renamed Post Slug** | API checks `[publishing].[SlugRedirects]` first -> returns `301 Permanent Redirect` to current slug; if absent, returns `404` HTML shell + `noindex` meta tag. |
| **Concurrent Post Edit (2 tabs)** | SQL Server `rowversion` throws `DbUpdateConcurrencyException` -> `ConcurrencyExceptionHandler` emits `409 Conflict` ProblemDetails -> React editor shows non-destructive "Reload / Copy Diff" recovery banner. |
| **Email provider timeout on Double Opt-In** | `SubscriberCreatedDomainEvent` is durably persisted in `[audience].[OutboxMessages]` inside the same SQL transaction -> retried with exponential backoff (`UPDLOCK, READPAST`) without losing the subscriber. |
| **Unauthorized `/admin` API call** | Global `FallbackPolicy` + pre-parsing RBAC rejects with `401`/`403` RFC 9457 `ProblemDetails` before body or multipart stream parsing. |