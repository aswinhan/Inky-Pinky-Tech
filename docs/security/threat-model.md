# Day-0 Threat Model — Inky Pinky Tech (18 Vibe-Coded Holes)

## 1. Trust Boundaries
- **Boundary 1 — Anonymous Internet -> Duende BFF (Public Routes):** `/`, `/posts/*`, `/pages/*`, `/sitemap.xml`, `/rss.xml`, `/llms.txt`, `POST /api/v1/audience/subscribe`, `POST /api/v1/audience/contact`, `POST /api/v1/analytics/events`.
- **Boundary 2 — Author Browser -> Duende BFF -> API (`/admin` & `/api/v1/admin/*`):** Strictly authenticated via OIDC + PKCE (`__Host-` cookie + `X-CSRF: 1` + `TenantAdmin` role).
- **Boundary 3 — API -> Private Media Storage & Outbound Email/IndexNow:** Managed Identity + SSRF `ConnectCallback`.

## 2. Project-Specific High-Risk Attack Surfaces & Controls
| Threat Vector (18-Hole Ref) | Inky Pinky Tech Attack Scenario | Deterministic Control |
|---|---|---|
| **XSS via Markdown / `<head>` SEO / SVG (#2, #15)** | Malicious `<script>` or `</script>` in post title, Markdown body, quiz text, or uploaded diagram SVG. | Strict AST Markdown sanitizer (no raw HTML), `HtmlEncoder` + `</script>` escaping in BFF SEO injector, `FileUploadGuard` XXE-off SVG sanitizer + `CSP: default-src 'none'; sandbox`. |
| **Unauthenticated Admin / Draft Leak (#10, #17)** | Guessing `/api/v1/admin/posts` or reading unpublished `Draft` by slug/ID. | Global `FallbackPolicy`; explicit public allowlist verified by `EndpointDataSource` test; public read slices filter strictly `Status == Published`; drafts viewable only via HMAC-signed 24h `DraftPreviewToken`. |
| **Pre-Parsing Upload / Body DoS (#15, #17)** | Anonymous or low-privilege caller POSTs 50 MB multipart file to `/api/v1/admin/media`. | Strict middleware order rejects `401`/`403` BEFORE multipart/JSON parsing (`NegativeSecuritySuiteTests`). |
| **Contact Form / Newsletter / Analytics Flood (#14)** | Bot spams `/audience/subscribe`, `/audience/contact`, or fakes analytics views. | Redis `AuthStrict` / `PublicFormStrict` per-IP sliding-window rate limits (`429` + `Retry-After`) + honeypot field + double opt-in confirmation token + strict `.NET 10` validation & `UnmappedMemberHandling.Disallow`. |
| **SSRF via IndexNow / Link Preview / Webhooks (#4)** | Author or future webhook enters `https://169.254.169.254` or internal IP. | `AddSafeOutboundHttpClient` (`SocketsHttpHandler.ConnectCallback` blocking private/IMDS IPs + `AllowAutoRedirect=false` + HTTPS 443). |
| **Public Storage Exposure (#13)** | Unintended exposure of draft attachments or SQL backups. | Separate private container for drafts/SQL backups (WORM-immutable); public media container permits only validated, sanitized public blog images served with `X-Content-Type-Options: nosniff`. |