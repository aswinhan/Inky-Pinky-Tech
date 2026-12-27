# AGENTS.md — Inky Pinky Tech Engineering Constitution

## 1. Verified Stack & Commands
- **Backend:** .NET 10 LTS, Clean Slice Modular Monolith (5 modules: Publishing, Media, Audience, Discovery, Analytics), Duende BFF + YARP, .NET Aspire, EF Core 10 (SQL 2025), Vanilla HybridCache + Redis L2.
- **Frontend:** Pure Vite React 19 SPA (Public Interactive Blog + `/admin` CMS/CRM), TypeScript (strict), Base UI (`@base-ui/react`), Tailwind v4 (Strict Semantic-Only), TanStack Router/Query, `openapi-fetch`, Zod `.strip()`, Zustand.
- **Build & Format:** `dotnet format --verify-no-changes && dotnet build InkyPinkyTech.slnx --no-restore`
- **Run All Tests:** `dotnet test InkyPinkyTech.slnx` (`Aspire.Hosting.Testing` + `Respawn` + `NetArchTest`)
- **Sync OpenAPI -> TS:** `npm --prefix ui run generate:api`
- **Frontend Gate:** `npm --prefix ui run typecheck && npm --prefix ui run lint && npm --prefix ui run test -- --run`
- **Local Full Stack:** `dotnet run --project src/InkyPinkyTech.AppHost`

## 2. Risk-Tiered Workflow (Mandatory Before Coding)
- **Tier 0 (1-file trivial/hotfix):** Failing test -> fix -> verify.
- **Tier 1 (Single slice, 1–5 files):** Complete `docs/templates/mini-spec-template.md` with EARS criteria & Out-of-Scope fence.
- **Tier 2 (Cross-module, migration, directive, cache/contract):** OpenSpec (`openspec/changes/<id>/`) + 3–5 Grilling Qs first.
- **Tier 3 (Auth, BFF SEO injection, Media/SVG, Public forms, AI):** Tier 2 + `docs/security/threat-model.md` + immutable ADR + human sign-off.

## 3. Non-Negotiable Invariants
- **Strict Clean Slice & Zero Warnings:** `TreatWarningsAsErrors=true` everywhere (including Debug); 2 projects per module (`.PublicApi` + internal module); `BannedSymbols.txt` enforced (`TimeProvider`, `IHttpClientFactory`).
- **Zero Magic Strings:** Roles, policies, headers, cache keys, filter names, directive types, and error codes use strongly typed constants/enums.
- **Fail-Closed Auth & Pre-Parsing 403:** Global `FallbackPolicy`; only audited public blog/feed/subscribe/contact/beacon routes use `.AllowAnonymous()`; RBAC `403` fires before body/stream parsing.
- **Public SEO & Interactive Safety:** HTML-encode all BFF `<head>` injections; allow ONLY whitelisted Markdown learning directives (zero raw HTML/JSX execution); `UnmappedMemberHandling = Disallow`.
- **Tenant & Data Safety:** Keep EF Core 10 `TenantIsolation` Named Query Filter active (never bare `.IgnoreQueryFilters()`); 100% EF Core 10 (no Dapper); explicit `HasMaxLength` from Domain constants.
- **Test Immutability:** NEVER weaken, skip, or delete approved acceptance/security tests to pass CI or Stryker.

## 4. Do Not Modify Without Explicit Approval
- `ui/src/api/generated/**`, `ui/src/app/routeTree.gen.ts`, `src/**/Migrations/**`
- `AGENTS.md`, `DESIGN.md`, `.github/**`, `.clinerules/**`, `openspec/specs/**`