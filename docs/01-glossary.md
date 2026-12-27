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
| **MediaAsset** | `Media` | Uploaded raster image, PDF, or sanitized SVG stored under a UUIDv7 storage key with mandatory `AltText`, byte size, dimensions, and SHA-256 hash. |
| **Subscriber** | `Audience` | CRM contact with explicit status (`PendingConfirmation`, `Active`, `Unsubscribed`, `Bounced`). Requires double opt-in token confirmation before becoming `Active`. |
| **ContactInquiry** | `Audience` | Inbound portfolio/consulting lead submitted via `/contact` with status pipeline (`New`, `Replied`, `Archived`, `Spam`). Rate-limited strictly by Client IP. |
| **DailyPostMetric** | `Analytics` | Aggregated, cookie-free daily rollup (`DateUtc`, `PostId`, `Views`, `UniqueVisitorHashCount`, `AvgReadDepthPct`, `QuizCompletions`, `Conversions`) containing zero raw IP or PII storage. |