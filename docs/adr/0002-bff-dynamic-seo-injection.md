# ADR-0002: Keep Pure Vite React 19 SPA With .NET 10 BFF Dynamic SEO & llms.txt Injection

- **Status:** Accepted
- **Date:** 2026-12-24
- **Risk Tier:** Tier 3 (Public Ingress & Architecture)

## 1. Context & Problem Statement
Our Engineering OS mandates a pure Vite React 19 SPA behind Duende BFF + YARP (eliminating Next.js / React Server Components deserialization RCEs). However, social crawlers (LinkedIn, X, Discord, WhatsApp) and AI engines do not run client-side JavaScript, requiring server-rendered OpenGraph tags, JSON-LD `BlogPosting` schema, and structured Markdown discovery files.

## 2. Decision Outcome
Serve the entire Public Blog and Admin CMS/CRM from one Vite React 19 SPA hosted by `.NET 10` Duende BFF. On public content routes (`/`, `/posts/{slug}`, `/series/{slug}`, `/pages/{slug}`), BFF middleware reads compact cached SEO metadata via `HybridCache` + Redis L2 and injects `<title>`, `<meta>`, `og:*`, `twitter:*`, canonical `<link>`, `<script type="application/ld+json">`, and sanitized `<noscript>` article content into `index.html`. Serve `/sitemap.xml`, `/rss.xml`, `/robots.txt`, `/llms.txt`, and `/llms-full.txt` natively from `.NET 10` Minimal APIs.

## 3. Consequences
- **Positive:** One frontend codebase, shared `DESIGN.md` tokens, zero Node.js SSR server tier, full rich link previews, and 2026 AI-engine discoverability (`llms.txt` + `llms-full.txt`).
- **Negative & Mitigation:** BFF must HTML-encode all injected metadata strictly to prevent Reflected/Stored XSS inside `<head>`. Mitigated via `HtmlEncoder.Default` + strict JSON-LD `</script>` escaping + automated integration tests.

## 4. Deterministic Enforcement
Integration tests asserting exact `og:title`, `application/ld+json`, escaped script payloads, and `200 OK` on `/sitemap.xml`, `/rss.xml`, `/llms.txt`.