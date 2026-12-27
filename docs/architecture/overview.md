# Architecture Overview — Inky Pinky Tech

## 1. System Context & Clean Slice Topology
Inky Pinky Tech runs as a **.NET 10 Clean Slice Modular Monolith** fronted by a **Duende BFF + YARP** host serving a single **Vite React 19 SPA** (`Public Blog` + `/admin` CMS/CRM).

### Clean Slice Modules (2 Projects Each: `.PublicApi` + Internal Module)
1. **Publishing (`[publishing]`):** `Post` (with `AccessTier` Day-0 hook & C# 14 `field` keyword guards), `Page`, `Series`, `Category` (hierarchical `ParentCategoryId` tree), `Tag`, `PostRevision`, `EditorialQualityReport` (pre-publish gate), `SlugRedirect`, `SiteSettings`, Scheduled Publish worker, `Idempotency-Key` support on post creation.
2. **Media (`[media]`):** `MediaAsset`, `FileUploadGuard` (magic bytes + XXE-off SVG sanitizer), async ImageSharp pipeline generating responsive WebP variants (`300w`/`800w`/`1200w`) with automatic EXIF/GPS metadata stripping, `Idempotency-Key` support on upload, Azure Blob / Azurite storage.
3. **Audience (`[audience]`):** `Subscriber` (double opt-in + automated Welcome email via Outbox), `Segment`, `ContactInquiry`, CRM enrichment (`LeadScore`, `Company`, `JobTitle`, `OriginPostSlug`, `Referrer`, `UtmSource`/`UtmMedium`/`UtmCampaign`, topic `AutoTags`).
4. **Discovery (`[discovery]`):** Read-only SEO/Feed projections (`/sitemap.xml`, `/rss.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`), SQL Server 2025 Full-Text Search (`FREETEXTTABLE` ranking), algorithmic Related Posts (weighted tag intersection + logarithmic time decay), Author E-E-A-T `Person` JSON-LD & SEO health endpoint, BFF `<head>` metadata endpoint.
5. **Analytics (`[analytics]`):** Privacy-first beacon ingestion (`POST /api/v1/analytics/events`), Redis HyperLogLog (`PFADD`) unique-reader counting + write-behind view buffering flushed periodically into `DailyPostMetric`, daily SQL rollups via `SqlQuery<T>()`, CRM KPI views.

### Cross-Cutting Modularity & Auth Resilience
- **`IModuleDatabaseMigrator`:** Each module registers its own migrator implementation so startup applies schema migrations cleanly without exposing internal `DbContext` types across boundaries.
- **`IPolicyFactory` & Resource-Based Auth:** Centralized policy registration separating `Edit Own Drafts` (owner-matched `ContentEditor`) from `Edit/Delete Any Post` (`TenantAdmin` or elevated policy).
- **`Idempotency-Key` Header:** Post creation (`POST /api/v1/publishing/posts`) and media upload (`POST /api/v1/media/assets`) accept optional `Idempotency-Key` headers to guarantee safe client retries.
- **C# 14 `field` Keyword:** Domain entities use C# 14 `field`-backed properties for concise null/length/normalization invariants with zero boilerplate backing fields.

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