# Discovery Brief — Inky Pinky Tech

## 1. Vision & Positioning
**Inky Pinky Tech** is a modern, interactive personal developer blog, engineering portfolio, and custom Admin CMS/CRM. Unlike static text-only tech blogs, articles double as hands-on learning guides featuring interactive checkpoints, step-by-step code walkthroughs, tactile micro-interactions, and instant keyboard search—backed by a fast, high-density enterprise CMS/CRM for publishing, media management, audience growth, and privacy-first analytics.

- **Tenancy Model:** Single-Tenant in Release 1 (one default `TenantId` for Inky Pinky Tech) with EF Core 10 `TenantIsolation` Named Query Filters active from Day 0 so the platform can SaaS-ify cleanly without schema rewrites.
- **Dual-Surface Cohesion:** One Vite React 19 SPA fronted by a `.NET 10` Duende BFF + YARP gateway, sharing a single semantic Tailwind v4 token family with two intentional densities:
  - **Public Blog & Portfolio:** Airy, modern, playful, and interactive learning experience using custom **Inky Pinky Tech** brand colors.
  - **Admin CMS/CRM (`/admin`):** High-clarity, high-density editorial & audience ledger.

## 2. Target Personas & Primary Journeys
1. **Developer Reader (Anonymous Public Visitor):**
   - Discovers posts via Google/AI search (`llms.txt`, JSON-LD) or social links (rich OpenGraph cards).
   - Reads interactively: toggles step-by-step code walkthroughs, solves inline knowledge-check quizzes, copies snippets, jumps via sticky ToC or `Ctrl+K` Command Palette, explores Series tracks, views Portfolio projects, subscribes to the newsletter, or sends a contact inquiry.
2. **Owner / Author (`TenantAdmin` via Duende BFF + OIDC):**
   - Authors Markdown posts with custom interactive directives in a split live-preview editor.
   - Manages editorial lifecycle (`Draft` -> `Scheduled` -> `Published` -> `Archived`), inspects/restores immutable revision history, uploads magic-byte-verified media & sanitized SVGs, configures SEO/OG metadata & `301` redirects, manages double-opt-in subscribers & contact leads, and tracks privacy-first post analytics.

## 3. Release 1 (MVP) Scope
- **Public Blog & Portfolio:** Home/Feed, Post Detail with Interactive Learning Directives (`:::tip`, `:::warning`, `:::quiz`, `:::steps`, `:::compare`, Mermaid, syntax-highlighted copyable code blocks), Reading Progress + Bookmark/Reaction micro-interactions, Multi-Part Series & Tags, Static Pages (`/about`, `/projects`, `/uses`, `/contact`), `Ctrl+K` Search, BFF dynamic `<head>` SEO/OG/JSON-LD/`<noscript>` injection, `/sitemap.xml`, `/rss.xml`, `/robots.txt`, `/llms.txt` & `/llms-full.txt`, Light/Dark toggle.
- **Admin CMS (`/admin`):** Posts & Pages CRUD, Split Markdown + Live Interactive Preview Editor, Lifecycle transitions + Scheduled Publishing worker, Immutable Revision History & Restore, Time-Limited Signed Draft Preview links, Media/SVG Vault (Azurite/Azure Blob), SEO/OG Previewer & `301` Slug Redirect Manager.
- **Core CRM & Analytics:** Double-opt-in Newsletter Subscription + Unsubscribe flow, Subscriber Directory & Tagging, Contact/Lead Inquiry Inbox (`New -> Replied -> Closed`), Privacy-First Analytics beacon & Post Performance Dashboard.

## 4. Explicit Out of Scope for Release 1 (Deferred to Release 2)
- Bulk Newsletter Campaign Composer & automated email blast scheduling (Release 2).
- Public Threaded Reader Comments & moderation queue (Release 2).
- External Scoped Content API Keys & outbound customer webhooks (Release 2).
- AI Writing / SEO Assistant & multi-tenant custom-domain onboarding UI (Release 2).