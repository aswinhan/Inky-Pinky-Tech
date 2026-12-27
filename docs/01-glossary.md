# Domain Glossary — Inky Pinky Tech

| Term | Owning Module | Definition & Business Invariants |
|---|---|---|
| **Post** | `Publishing` | Primary editorial/learning article. Owned by `PostId` (UUIDv7). Unique `Slug` per tenant among non-deleted posts. Changing a published `Slug` auto-creates a `301 SlugRedirect`. |
| **PostStatus** | `Publishing` | Strongly typed enum: `Draft (0)` -> `InReview (1)` -> `Scheduled (2)` -> `Published (3)` -> `Archived (4)`. Invalid transitions return `Result.Failure`. |
| **PostRevision** | `Publishing` | Immutable snapshot (`VersionNumber`, `MarkdownBody`, `Title`, `CapturedAtUtc`, `AuthorId`) created automatically on every publish or explicit checkpoint; supports one-click restore. |
| **Series** | `Publishing` | Ordered multi-part learning track (e.g., "Clean Slice Architecture in .NET 10 — Part 1 to 5") linking `Post` records by explicit `PartOrder`. |
| **Page** | `Publishing` | Static portfolio/brand route (`/about`, `/projects`, `/uses`, `/now`) sharing the same sanitized Markdown + SEO pipeline as `Post`. |
| **Learning Directive** | `Publishing` | Safe, whitelisted custom Markdown block (`:::tip`, `:::warning`, `:::quiz`, `:::steps`, `:::compare`, `:::callout`) parsed into structured AST nodes and rendered by interactive React 19 components—zero arbitrary HTML/JS execution. |
| **DraftPreviewToken** | `Publishing` | HMAC-signed, time-limited (24h default) read-only token allowing preview of an unpublished `Draft` without granting Admin auth. |
| **AccessTier** | `Publishing` | Day-0 content gating enum (`Public`, `SubscribersOnly`, `Premium`) attached to `Post` records for future membership monetization without schema rewrites. |
| **Category** | `Publishing` | Hierarchical taxonomy node supporting `ParentCategoryId` self-referencing trees (e.g., `.NET` -> `EF Core 10`) with unique slug per tenant. |
| **EditorialQualityReport** | `Publishing` | Pre-publish quality gate scorecard evaluating SEO meta length, directive syntax validity, minimum word count, missing image alt text, and Author E-E-A-T readiness before publishing. |
| **MediaAsset** | `Media` | Uploaded raster image, PDF, or sanitized SVG stored under a UUIDv7 storage key with mandatory `AltText`, byte size, dimensions, SHA-256 hash, `ExifStripped` flag, and async ImageSharp WebP responsive variants (`300w`, `800w`, `1200w`). |
| **Subscriber** | `Audience` | CRM contact with explicit status (`Pending`, `Confirmed`, `Unsubscribed`), double opt-in confirmation + automated Welcome email via Outbox, and enrichment (`LeadScore`, `Company`, `JobTitle`, `OriginPostSlug`, `Referrer`, `UtmSource`/`UtmMedium`/`UtmCampaign`, `AutoTags`). |
| **ContactInquiry** | `Audience` | Inbound portfolio/consulting lead submitted via `/contact` with status pipeline (`New`, `Replied`, `Closed`), `LeadScore`, `Company`, `JobTitle`, `OriginPostSlug`, `Referrer`, UTM attribution, and topic `AutoTags`. Rate-limited strictly by Client IP. |
| **RelatedPostSummary** | `Discovery` | Algorithmically ranked recommendation computed via weighted tag intersection plus logarithmic time decay so older evergreen guides stay discoverable alongside recent posts. |
| **DailyPostMetric** | `Analytics` | Aggregated, cookie-free daily rollup (`DateUtc`, `PostId`, `Views`, `UniqueVisitorHashCount`, `AvgReadDepthPct`, `QuizCompletions`, `Conversions`) fed by Redis HyperLogLog (`PFADD`) + write-behind view buffering with zero raw IP or PII storage. |
| **IModuleDatabaseMigrator** | `SharedKernel` | Module contract enabling deterministic per-slice EF Core 10 migration execution in order without centralizing internal `DbContext` types. |
| **IPolicyFactory** | `SharedKernel` | Declarative authorization policy factory registering fail-closed RBAC and Resource-Based Auth policies (e.g., `ContentEditor` own-draft ownership vs. `TenantAdmin` override). |