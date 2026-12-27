/**
 * Inky Pinky Tech — Disposable Local Preview BFF + API Mock Server
 * -----------------------------------------------------------------
 * Pure Node.js (built-in `node:http`, `node:crypto`, `node:url`).
 * Zero npm dependencies. Zero edits to production React source files.
 *
 * Start:
 *   node scripts/dev-preview-server.mjs
 *
 * Pair with Vite dev server:
 *   $env:services__bff__http__0="http://localhost:7001"; npm --prefix ui run dev
 */

import http from "node:http";
import crypto from "node:crypto";
import { URL } from "node:url";

const PORT = Number(process.env.PORT ?? 7001);
const HOST = "127.0.0.1";
const COOKIE_NAME = "ipt_preview_role";
const TENANT_ID = "ipt-primary";

// ---------------------------------------------------------------------------
// Dev Users (matches ui/src/lib/auth.ts RoleId)
// ---------------------------------------------------------------------------
const DEV_USERS = {
  TenantAdmin: {
    sub: "11111111-1111-4111-8111-111111111111",
    name: "Aswin Rajan",
    email: "aswin@inkypinky.tech",
    tenant_id: TENANT_ID,
    role: "TenantAdmin",
    label: "Full Access",
    summary: "All CMS, CRM, Settings, RBAC, Backups & Audit Logs",
  },
  ContentEditor: {
    sub: "22222222-2222-4222-8222-222222222222",
    name: "Maya",
    email: "maya@inkypinky.tech",
    tenant_id: TENANT_ID,
    role: "ContentEditor",
    label: "CMS & CRM",
    summary: "Posts, Media, Taxonomy, SEO & CRM; blocked (403) on Ops/RBAC",
  },
  Viewer: {
    sub: "33333333-3333-4333-8333-333333333333",
    name: "Raj",
    email: "raj@inkypinky.tech",
    tenant_id: TENANT_ID,
    role: "Viewer",
    label: "Read-Only Admin",
    summary: "Read-only CMS & CRM; blocked (403) on Writes & Ops/RBAC",
  },
};

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------
const nowIso = () => new Date().toISOString();
const daysAgoIso = (days, hours = 0) =>
  new Date(Date.now() - (days * 86_400_000 + hours * 3_600_000)).toISOString();
const daysAheadIso = (days) =>
  new Date(Date.now() + days * 86_400_000).toISOString();
const newTraceId = () => crypto.randomBytes(16).toString("hex");
const newUuid = () => crypto.randomUUID();
const newRowVersion = () => crypto.randomBytes(8).toString("base64");

function sanitizeReturnUrl(raw) {
  if (typeof raw !== "string" || raw.length === 0) return "/admin";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/admin";
  return raw;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

function getSessionUser(req) {
  const cookies = parseCookies(req.headers.cookie);
  const role = cookies[COOKIE_NAME];
  if (role && Object.prototype.hasOwnProperty.call(DEV_USERS, role)) {
    return DEV_USERS[role];
  }
  return null;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(body);
}

function sendProblem(
  res,
  status,
  title,
  detail,
  errorCode,
  instance,
  errors,
) {
  const traceId = newTraceId();
  const payload = {
    type: `https://errors.inkypinky.tech/${String(errorCode || `http-${status}`).toLowerCase()}`,
    title,
    status,
    detail,
    instance,
    traceId,
    errorCode,
  };
  if (errors) payload.errors = errors;

  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/problem+json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Trace-Id": traceId,
  });
  res.end(body);
  return traceId;
}

function sendHtml(res, status, html, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(html);
}

function sendRedirect(res, location, extraHeaders = {}) {
  res.writeHead(302, {
    Location: location,
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end();
}

function readBody(req, limitBytes = 2_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(new Error("PAYLOAD_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function readJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

function svgDataUri(title, subtitle, accent = "#FFB020") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <rect width="800" height="450" fill="#14213D"/>
    <rect x="28" y="28" width="744" height="394" rx="20" fill="#0E172B" stroke="#243456" stroke-width="2"/>
    <circle cx="88" cy="88" r="18" fill="${accent}"/>
    <rect x="122" y="76" width="180" height="12" rx="6" fill="#F1ECE3" opacity="0.9"/>
    <rect x="122" y="96" width="110" height="8" rx="4" fill="#B8C1D1" opacity="0.6"/>
    <text x="68" y="228" fill="#F1ECE3" font-family="system-ui, sans-serif" font-size="36" font-weight="700">${escapeHtml(title)}</text>
    <text x="68" y="272" fill="#B8C1D1" font-family="system-ui, sans-serif" font-size="20">${escapeHtml(subtitle)}</text>
    <rect x="68" y="328" width="160" height="42" rx="21" fill="${accent}"/>
    <text x="148" y="355" text-anchor="middle" fill="#14213D" font-family="system-ui, sans-serif" font-size="14" font-weight="700">INKY PINKY TECH</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ---------------------------------------------------------------------------
// Seeded In-Memory State
// ---------------------------------------------------------------------------
const RICH_ARTICLE_MARKDOWN = `## Why RBAC Breaks When It Runs Too Late

Most ASP.NET Core teams attach authorization inside a MediatR behavior or right after model binding. That looks tidy, until an attacker uploads a 25 MB JSON payload or malformed multipart stream to an admin endpoint they are not even allowed to call.

In **Inky Pinky Tech**, our non-negotiable invariant is **fail-closed, pre-parsing 403**. The endpoint filter and authorization middleware reject unauthorized callers *before* a single byte of the request body is deserialized into memory.

:::tip title="Defense-in-Depth Rule"
Treat every byte of untrusted input as a CPU and memory allocation cost. Reject unauthenticated (401) and forbidden (403) callers at the routing edge before JSON binding, Zod parsing, or stream buffering ever begins.
:::

## Step-by-Step: Hardening a Minimal API Endpoint

Walk through how our Clean Slice endpoint locks down role enforcement and RFC 9457 error responses in .NET 10.

:::steps title="Pre-Parsing RBAC Pipeline in .NET 10" file="PublishingEndpoints.cs" lang="csharp"
\`\`\`csharp
var ops = app.MapGroup("/api/v1/ops")
    .RequireAuthorization(AuthPolicies.TenantAdminOnly);

ops.MapPost("/backups/trigger", async (
    IOpsBackupService backups,
    CancellationToken ct) =>
{
    var result = await backups.TriggerAsync(ct);
    return TypedResults.Accepted($"/api/v1/ops/backups/{result.Id}", result);
})
.WithName("triggerBackup")
.AddEndpointFilter<AuditDeniedFilter>()
.DisableAntiforgery();
\`\`\`
- lines=1-2 | Route Group Policy | Attach TenantAdminOnly at the route group so authorization runs in UseAuthorization before body parsing.
- lines=4-9 | Typed Handler | The handler receives only DI services when the request has already passed RBAC checks.
- lines=11-12 | Audit & OpenAPI | Attach strongly typed operation names and audit filters so denied probes record a traceId.
:::

## Anti-Pattern vs. Clean Slice Pro

Toggle between the vulnerable handler-level check and the safe routing-edge policy.

:::compare title="Where Should Role Checks Live?" lang="csharp" antiLabel="Handler-Level Check (Avoid)" proLabel="Routing-Edge Policy (Recommended)"
### anti
Deserializing the request body before checking roles wastes memory and exposes validation errors to unauthorized callers.
\`\`\`csharp
app.MapPost("/api/v1/ops/backups/trigger", async (
    TriggerBackupRequest body, // Already parsed!
    ClaimsPrincipal user) =>
{
    if (!user.IsInRole("TenantAdmin"))
        return Results.Forbid();

    return Results.Accepted(value: body);
});
\`\`\`
### pro
Policy enforcement runs inside UseAuthorization() before model binding, returning RFC 9457 ProblemDetails immediately.
\`\`\`csharp
app.MapPost("/api/v1/ops/backups/trigger", async (
    IOpsBackupService backups,
    CancellationToken ct) =>
{
    var result = await backups.TriggerAsync(ct);
    return TypedResults.Accepted(value: result);
})
.RequireAuthorization(AuthPolicies.TenantAdminOnly);
\`\`\`
:::

## Interactive Checkpoint

Verify your intuition before shipping a new privileged endpoint in your modular monolith.

:::quiz title="Quick Security Check"
question: When should a 403 Forbidden response fire on a TenantAdmin-only POST endpoint?
- [ ] Inside the domain command handler after FluentValidation passes
- [x] Inside UseAuthorization() at the routing edge before request body parsing
- [ ] Inside the React UI by hiding the submit button from Viewer roles
- [ ] After EF Core opens a database transaction for the tenant
explanation: Hiding buttons in the UI is good UX, not security. Checking roles inside UseAuthorization() before body parsing guarantees both unauthorized attackers and malformed payloads are rejected early with minimal resource usage.
:::

:::takeaway title="Zero-Trust Checklist"
Always pair a global FallbackPolicy with explicit AllowAnonymous() routes, strongly typed policy constants, and automated NetArchTest + integration tests asserting 403 responses with oversized payloads.
:::`;

const seriesList = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001",
    title: ".NET 10 Clean Slice Mastery",
    slug: "net10-clean-slice",
    description:
      "Architecting modular monoliths with 2 projects per slice, EF Core 10 named query filters, and zero-warning discipline.",
    postCount: 3,
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0002",
    title: "Fail-Closed Web Security",
    slug: "security-by-design",
    description:
      "Duende BFF same-origin auth, pre-parsing RBAC 403s, sanitized SVG vaults, and safe Markdown learning directives.",
    postCount: 2,
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0003",
    title: "React 19 & Material Design 3",
    slug: "react19-material-craft",
    description:
      "Building semantic Tailwind v4 token systems, Base UI accessible primitives, and high-density admin ledgers.",
    postCount: 1,
  },
];

const tagsList = [
  { name: ".NET 10", slug: "net-10", postCount: 4 },
  { name: "Security", slug: "security", postCount: 3 },
  { name: "EF Core 10", slug: "ef-core-10", postCount: 2 },
  { name: "Architecture", slug: "architecture", postCount: 3 },
  { name: "React 19", slug: "react-19", postCount: 2 },
  { name: "Caching", slug: "caching", postCount: 1 },
  { name: "RBAC", slug: "rbac", postCount: 2 },
  { name: "Design Systems", slug: "design-systems", postCount: 1 },
];

const categories = [
  {
    id: "11111111-aaaa-4aaa-8aaa-111111110001",
    name: "Backend Engineering",
    slug: "backend-engineering",
    description: ".NET 10, SQL Server 2025, caching, and API design.",
    parentCategoryId: null,
    postCount: 4,
  },
  {
    id: "11111111-aaaa-4aaa-8aaa-111111110002",
    name: "EF Core 10 & Data",
    slug: "ef-core-10-data",
    description: "Named query filters, full-text search, and concurrency.",
    parentCategoryId: "11111111-aaaa-4aaa-8aaa-111111110001",
    postCount: 2,
  },
  {
    id: "11111111-aaaa-4aaa-8aaa-111111110003",
    name: "Security & Auth",
    slug: "security-auth",
    description: "Duende BFF, RBAC, sanitization, and fail-closed invariants.",
    parentCategoryId: "11111111-aaaa-4aaa-8aaa-111111110001",
    postCount: 2,
  },
  {
    id: "11111111-aaaa-4aaa-8aaa-111111110004",
    name: "Frontend Craft",
    slug: "frontend-craft",
    description: "React 19, Base UI, Tailwind v4 tokens, and accessibility.",
    parentCategoryId: null,
    postCount: 2,
  },
  {
    id: "11111111-aaaa-4aaa-8aaa-111111110005",
    name: "Design Systems",
    slug: "design-systems",
    description: "Material Design 3 semantic tokens and dual density.",
    parentCategoryId: "11111111-aaaa-4aaa-8aaa-111111110004",
    postCount: 1,
  },
];

const staticPages = [
  {
    id: "page-about",
    title: "About Inky Pinky Tech",
    slug: "/about",
    kind: "Page",
    snippet:
      "Engineering notebook, interactive architecture lab, and production stories by Aswin Rajan.",
  },
  {
    id: "page-projects",
    title: "Projects & Open Source",
    slug: "/projects",
    kind: "Page",
    snippet:
      "Clean Slice templates, Aspire tooling, Base UI components, and Material Design 3 starters.",
  },
  {
    id: "page-uses",
    title: "Uses — Stack & Hardware",
    slug: "/uses",
    kind: "Page",
    snippet:
      "Daily tools: .NET 10 LTS, SQL Server 2025, Vite React 19, Windows Terminal, and JetBrains Mono.",
  },
];

const posts = [
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0001",
    title: "Closing Pre-Parsing RBAC Gaps in .NET 10 Minimal APIs",
    slug: "closing-pre-parsing-rbac-net10",
    excerpt:
      "How to enforce fail-closed 403 policies before JSON deserialization, multipart buffering, or validation executes in ASP.NET Core 10.",
    coverImageUrl: svgDataUri(
      "Pre-Parsing RBAC",
      ".NET 10 Routing-Edge Authorization",
      "#FFB020",
    ),
    status: "Published",
    readingTimeMinutes: 8,
    seriesSlug: "security-by-design",
    tags: [".NET 10", "Security", "RBAC"],
    publishedAtUtc: daysAgoIso(2, 4),
    updatedAtUtc: daysAgoIso(1, 2),
    hasInteractiveQuiz: true,
    seoTitle: "Closing Pre-Parsing RBAC Gaps in .NET 10 | Inky Pinky Tech",
    seoDescription:
      "Enforce fail-closed pre-parsing 403 authorization in .NET 10 Minimal APIs with RFC 9457 ProblemDetails.",
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: RICH_ARTICLE_MARKDOWN,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0002",
    title: "Clean Slice Modular Monolith: Two Projects Per Boundary",
    slug: "clean-slice-modular-monolith-boundaries",
    excerpt:
      "Splitting every module into .PublicApi and an internal implementation project keeps NetArchTest green and prevents accidental coupling.",
    coverImageUrl: svgDataUri(
      "Clean Slice",
      "2 Projects Per Module Boundary",
      "#4ADE80",
    ),
    status: "Published",
    readingTimeMinutes: 10,
    seriesSlug: "net10-clean-slice",
    tags: [".NET 10", "Architecture"],
    publishedAtUtc: daysAgoIso(7, 3),
    updatedAtUtc: daysAgoIso(6, 1),
    hasInteractiveQuiz: true,
    seoTitle: "Clean Slice Modular Monolith Boundaries",
    seoDescription: "Keep modular monoliths clean with .PublicApi contracts.",
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## Boundaries Beat Folder Conventions

Folder-only modularity decays the first time a deadline hits. Splitting each module into \`Module.PublicApi\` and \`Module\` makes illegal cross-module references fail at **compile time**.

:::tip title="Compiler-Enforced Architecture"
Only expose DTOs, integration events, and public query interfaces in \`.PublicApi\`. Keep DbContexts, entities, and endpoints \`internal\`.
:::

## Verifying with NetArchTest

Combine project references with a fast architecture test suite in CI so no internal namespace leaks across slices.

:::quiz title="Architecture Check"
question: Which project should hold a module's EF Core DbContext?
- [ ] Module.PublicApi
- [x] The internal Module project
- [ ] A shared global Infrastructure project
- [ ] The Frontend BFF host
explanation: Keeping DbContext internal guarantees other slices cannot write ad-hoc joins into tables they do not own.
:::`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0003",
    title: "EF Core 10 Named Query Filters for Bulletproof Tenant Isolation",
    slug: "ef-core-10-named-query-filters",
    excerpt:
      "Replacing bare IgnoreQueryFilters() with EF Core 10 named TenantIsolation filters prevents accidental cross-tenant data leaks.",
    coverImageUrl: svgDataUri(
      "EF Core 10",
      "Named Query Filters & Tenant Safety",
      "#FFB020",
    ),
    status: "Published",
    readingTimeMinutes: 7,
    seriesSlug: "net10-clean-slice",
    tags: ["EF Core 10", "Security", ".NET 10"],
    publishedAtUtc: daysAgoIso(12, 5),
    updatedAtUtc: daysAgoIso(10, 4),
    hasInteractiveQuiz: false,
    seoTitle: "EF Core 10 Named Query Filters",
    seoDescription: "Named TenantIsolation filters keep multi-tenant queries safe.",
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## The Danger of Bare IgnoreQueryFilters()

Calling \`.IgnoreQueryFilters()\` disables *every* filter on an entity — including soft-delete and tenant isolation. With EF Core 10 named filters, you can selectively toggle \`SoftDelete\` while keeping \`TenantIsolation\` locked on.

:::warning title="Banned Pattern"
Never call bare \`.IgnoreQueryFilters()\` inside repository or query code. Enforce this invariant during code review and architecture checks.
:::`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0004",
    title: "Vanilla HybridCache + Redis L2: Stampede-Safe Reads",
    slug: "hybrid-cache-redis-l2-stampede-safe",
    excerpt:
      "Using .NET 10 HybridCache with Redis L2 eliminates thundering herds while keeping tag invalidation simple and predictable.",
    coverImageUrl: svgDataUri(
      "HybridCache",
      "L1 Memory + Redis L2 Architecture",
      "#FFB020",
    ),
    status: "Published",
    readingTimeMinutes: 6,
    seriesSlug: "net10-clean-slice",
    tags: [".NET 10", "Caching", "Architecture"],
    publishedAtUtc: daysAgoIso(18, 2),
    updatedAtUtc: daysAgoIso(15, 0),
    hasInteractiveQuiz: false,
    seoTitle: "Vanilla HybridCache + Redis L2",
    seoDescription: "Stampede-safe caching in .NET 10 with HybridCache.",
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## One API for L1 and L2

\`HybridCache\` coalesces concurrent cache misses automatically so a viral blog post hits SQL Server 2025 once instead of 500 times.

:::takeaway title="Use Strongly Typed Cache Keys"
Centralize every key and tag prefix inside a static constants class so invalidation never drifts from reads.
:::`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0005",
    title: "Whitelisted Markdown Directives Without MDX Execution Risk",
    slug: "whitelisted-markdown-directives-no-mdx",
    excerpt:
      "Why we parse :::quiz, :::steps, and :::compare into a strict React AST instead of executing untrusted JSX or raw HTML.",
    coverImageUrl: svgDataUri(
      "Safe Directives",
      "AST-Based Learning Components",
      "#4ADE80",
    ),
    status: "Published",
    readingTimeMinutes: 9,
    seriesSlug: "security-by-design",
    tags: ["Security", "React 19"],
    publishedAtUtc: daysAgoIso(24, 1),
    updatedAtUtc: daysAgoIso(20, 3),
    hasInteractiveQuiz: false,
    seoTitle: "Whitelisted Markdown Directives",
    seoDescription: "Interactive technical articles without MDX/eval risks.",
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## Interactive Learning, Zero Script Injection

Our parser accepts only six explicit directive tokens (\`quiz\`, \`steps\`, \`compare\`, \`tip\`, \`warning\`, \`takeaway\`) and renders every node as native React elements. Raw HTML tags are stripped before tokenization.

:::tip title="No dangerouslySetInnerHTML"
By outputting a typed AST instead of HTML strings, XSS via malformed Markdown becomes structurally impossible.
:::`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0006",
    title: "Strict Semantic Tailwind v4 Tokens with Material Design 3",
    slug: "semantic-tailwind-v4-material-3",
    excerpt:
      "Wiping default Tailwind palettes with --color-*: initial forces Linen, Navy, and Amber 60-30-10 discipline across light and dark modes.",
    coverImageUrl: svgDataUri(
      "Design Tokens",
      "Linen × Navy × Amber 60-30-10",
      "#FFB020",
    ),
    status: "Published",
    readingTimeMinutes: 5,
    seriesSlug: "react19-material-craft",
    tags: ["React 19", "Design Systems"],
    publishedAtUtc: daysAgoIso(31, 6),
    updatedAtUtc: daysAgoIso(28, 2),
    hasInteractiveQuiz: false,
    seoTitle: "Strict Semantic Tailwind v4 Tokens",
    seoDescription: "Enforce 60-30-10 WCAG AAA contrast with Tailwind v4.",
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## Wiping Raw Hues Pays Off Immediately

When \`bg-blue-500\` does not even exist in the compiled stylesheet, every contributor reaches for \`bg-surface-card\`, \`text-text-primary\`, and \`bg-action-primary\` naturally.

:::takeaway title="Contrast Guarantee"
Always pair Amber (#FFB020) buttons with Navy (#14213D) foreground text for a crisp 7.9:1 AAA contrast ratio.
:::`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0007",
    title: "Designing Duende BFF Same-Origin Cookie Flows for Vite SPAs",
    slug: "duende-bff-same-origin-vite-spa",
    excerpt:
      "Draft notes covering X-CSRF headers, slide=false session polling, and YARP route forwarding during local Aspire runs.",
    coverImageUrl: null,
    status: "Draft",
    readingTimeMinutes: 7,
    seriesSlug: "security-by-design",
    tags: ["Security", ".NET 10", "RBAC"],
    publishedAtUtc: null,
    updatedAtUtc: daysAgoIso(0, 5),
    hasInteractiveQuiz: false,
    seoTitle: null,
    seoDescription: null,
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## Draft Outline

- Keep tokens off localStorage and sessionStorage
- Require \`X-CSRF: 1\` on every API call
- Return RFC 9457 ProblemDetails on 401/403`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0008",
    title: "SQL Server 2025 Automated Restore Drills with Aspire",
    slug: "sql-server-2025-restore-drills",
    excerpt:
      "Scheduled post demonstrating how we verify backups automatically before trusting any disaster recovery runbook.",
    coverImageUrl: null,
    status: "Scheduled",
    readingTimeMinutes: 6,
    seriesSlug: "net10-clean-slice",
    tags: ["Architecture", "EF Core 10"],
    publishedAtUtc: null,
    updatedAtUtc: daysAgoIso(1, 0),
    hasInteractiveQuiz: false,
    seoTitle: "SQL Server 2025 Restore Drills",
    seoDescription: "Automated backup verification for production SQL Server 2025.",
    ogImageUrl: null,
    scheduledForUtc: daysAheadIso(3),
    rowVersion: newRowVersion(),
    markdownBody: `## Why Unverified Backups Do Not Count

A backup is only a hypothesis until you restore it into an isolated container and run a checksum query.`,
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0009",
    title: "Legacy .NET 8 Controller Migration Retrospective",
    slug: "legacy-net8-controller-retrospective",
    excerpt:
      "Archived field notes from migrating older MVC controllers to Minimal APIs and typed OpenAPI contracts.",
    coverImageUrl: null,
    status: "Archived",
    readingTimeMinutes: 4,
    seriesSlug: null,
    tags: [".NET 10"],
    publishedAtUtc: daysAgoIso(120, 0),
    updatedAtUtc: daysAgoIso(90, 0),
    hasInteractiveQuiz: false,
    seoTitle: null,
    seoDescription: null,
    ogImageUrl: null,
    scheduledForUtc: null,
    rowVersion: newRowVersion(),
    markdownBody: `## Archived Notes\n\nKept for historical comparison with our .NET 10 Clean Slice baseline.`,
  },
];

const revisionsByPostId = new Map(
  posts.map((p) => [
    p.id,
    [
      {
        id: newUuid(),
        versionNumber: 3,
        authorName: "Aswin Rajan",
        summary: "Added interactive checkpoint and tightened SEO metadata",
        createdAtUtc: p.updatedAtUtc,
      },
      {
        id: newUuid(),
        versionNumber: 2,
        authorName: "Maya",
        summary: "Copy-edited headings and verified code snippets",
        createdAtUtc: daysAgoIso(3, 6),
      },
      {
        id: newUuid(),
        versionNumber: 1,
        authorName: "Aswin Rajan",
        summary: "Initial draft created",
        createdAtUtc: daysAgoIso(5, 2),
      },
    ],
  ]),
);

const redirects = [
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccc0001",
    sourcePath: "/posts/pre-parsing-auth-net9",
    targetPath: "/posts/closing-pre-parsing-rbac-net10",
    statusCode: 301,
    hitCount: 418,
    createdAtUtc: daysAgoIso(18),
  },
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccc0002",
    sourcePath: "/blog/clean-slice",
    targetPath: "/posts/clean-slice-modular-monolith-boundaries",
    statusCode: 301,
    hitCount: 294,
    createdAtUtc: daysAgoIso(40),
  },
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccc0003",
    sourcePath: "/articles/efcore-filters",
    targetPath: "/posts/ef-core-10-named-query-filters",
    statusCode: 301,
    hitCount: 152,
    createdAtUtc: daysAgoIso(22),
  },
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccc0004",
    sourcePath: "/design-tokens",
    targetPath: "/posts/semantic-tailwind-v4-material-3",
    statusCode: 302,
    hitCount: 67,
    createdAtUtc: daysAgoIso(9),
  },
];

const mediaAssets = [
  {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddd0001",
    fileName: "pre-parsing-rbac-flow.svg",
    contentType: "image/svg+xml",
    sizeBytes: 18420,
    altText: "Diagram showing UseAuthorization running before request body parsing",
    url: svgDataUri("RBAC Edge Flow", "Sanitized SVG Diagram", "#FFB020"),
    isSanitizedSvg: true,
    exifStripped: true,
    variants: [],
    createdAtUtc: daysAgoIso(2, 5),
  },
  {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddd0002",
    fileName: "clean-slice-architecture.svg",
    contentType: "image/svg+xml",
    sizeBytes: 24110,
    altText: "Module diagram showing PublicApi and internal module project boundaries",
    url: svgDataUri("Clean Slice Map", "5 Modules × 2 Projects", "#4ADE80"),
    isSanitizedSvg: true,
    exifStripped: true,
    variants: [],
    createdAtUtc: daysAgoIso(7, 4),
  },
  {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddd0003",
    fileName: "hybrid-cache-l1-l2.webp",
    contentType: "image/webp",
    sizeBytes: 86340,
    altText: "HybridCache L1 memory and Redis L2 read-through topology",
    url: svgDataUri("HybridCache", "Stampede-Safe L1/L2 Reads", "#FFB020"),
    isSanitizedSvg: false,
    exifStripped: true,
    variants: [
      { widthLabel: "300w", widthPx: 300, format: "webp", url: "/media/hybrid-cache-300w.webp", sizeBytes: 14200 },
      { widthLabel: "800w", widthPx: 800, format: "webp", url: "/media/hybrid-cache-800w.webp", sizeBytes: 42800 },
      { widthLabel: "1200w", widthPx: 1200, format: "webp", url: "/media/hybrid-cache-1200w.webp", sizeBytes: 86340 },
    ],
    createdAtUtc: daysAgoIso(18, 1),
  },
  {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddd0004",
    fileName: "material-3-tokens-preview.png",
    contentType: "image/png",
    sizeBytes: 142890,
    altText: "Linen, Navy, and Amber 60-30-10 color palette matrix",
    url: svgDataUri("MD3 Tokens", "Linen / Navy / Amber", "#FFB020"),
    isSanitizedSvg: false,
    exifStripped: true,
    variants: [
      { widthLabel: "300w", widthPx: 300, format: "webp", url: "/media/md3-tokens-300w.webp", sizeBytes: 18900 },
      { widthLabel: "800w", widthPx: 800, format: "webp", url: "/media/md3-tokens-800w.webp", sizeBytes: 58400 },
      { widthLabel: "1200w", widthPx: 1200, format: "webp", url: "/media/md3-tokens-1200w.webp", sizeBytes: 109200 },
    ],
    createdAtUtc: daysAgoIso(30, 3),
  },
];

const inquiries = [
  {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeee0001",
    name: "Priya Nair",
    email: "priya.nair@contoso-cloud.example",
    subject: "Architecture review for .NET 10 modular monolith",
    message:
      "We enjoyed the Clean Slice post and would love to discuss a two-week architecture workshop for our platform team.",
    status: "New",
    leadScore: 88,
    company: "Contoso Cloud",
    jobTitle: "VP Engineering",
    originPostSlug: "clean-slice-modular-monolith-boundaries",
    referrer: "https://linkedin.com",
    utmSource: "linkedin",
    utmMedium: "social",
    utmCampaign: "dotnet10-launch",
    autoTags: ["enterprise", "workshop", "dotnet10"],
    createdAtUtc: daysAgoIso(0, 3),
  },
  {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeee0002",
    name: "Daniel Brooks",
    email: "dbrooks@northwind-dev.example",
    subject: "Question about EF Core 10 named query filters",
    message:
      "Does your TenantIsolation filter apply automatically to compiled queries or do you wrap them in a factory?",
    status: "New",
    leadScore: 62,
    company: "Northwind Dev",
    jobTitle: "Staff Engineer",
    originPostSlug: "ef-core-10-named-query-filters",
    referrer: "https://news.ycombinator.com",
    utmSource: "hackernews",
    utmMedium: "referral",
    utmCampaign: null,
    autoTags: ["efcore", "multi-tenant"],
    createdAtUtc: daysAgoIso(1, 6),
  },
  {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeee0003",
    name: "Hannah Chen",
    email: "hannah@atelier-systems.example",
    subject: "Speaking invite — DotNet Conf Local",
    message:
      "Would you be interested in presenting a 35-minute session on safe Markdown learning directives and pre-parsing RBAC?",
    status: "Replied",
    leadScore: 76,
    company: "Atelier Systems",
    jobTitle: "Principal Architect",
    originPostSlug: "closing-pre-parsing-rbac-net10",
    referrer: "https://x.com",
    utmSource: "x",
    utmMedium: "social",
    utmCampaign: "rbac-series",
    autoTags: ["speaking", "security"],
    createdAtUtc: daysAgoIso(4, 2),
  },
  {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeee0004",
    name: "Marcus Lindholm",
    email: "marcus@nordicgrid.example",
    subject: "Correction typo in HybridCache snippet",
    message:
      "Small note: in section 2, the sample tag array should use const strings rather than inline literals.",
    status: "Replied",
    leadScore: 34,
    company: "NordicGrid",
    jobTitle: "Senior Developer",
    originPostSlug: "hybrid-cache-redis-l2-stampede-safe",
    referrer: "https://google.com",
    utmSource: "organic",
    utmMedium: "search",
    utmCampaign: null,
    autoTags: ["feedback"],
    createdAtUtc: daysAgoIso(9, 1),
  },
  {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeee0005",
    name: "Sonia Kapoor",
    email: "sonia@kapoor.example",
    subject: "Newsletter RSS feed URL",
    message: "Just wanted to confirm where the public RSS feed will live once launched. Thanks!",
    status: "Closed",
    leadScore: 22,
    company: null,
    jobTitle: null,
    originPostSlug: "semantic-tailwind-v4-material-3",
    referrer: "direct",
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    autoTags: ["rss"],
    createdAtUtc: daysAgoIso(14, 4),
  },
];

const subscribers = [
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0001",
    email: "ananya.dev@example.com",
    status: "Confirmed",
    tags: [".NET 10", "Security"],
    autoTags: ["dotnet10", "rbac"],
    leadScore: 85,
    company: "Meridian Labs",
    jobTitle: "Principal Engineer",
    originPostSlug: "closing-pre-parsing-rbac-net10",
    referrer: "https://linkedin.com",
    utmSource: "linkedin",
    utmMedium: "social",
    utmCampaign: "rbac-series",
    confirmedAtUtc: daysAgoIso(3),
    createdAtUtc: daysAgoIso(3, 1),
  },
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0002",
    email: "liam.oconnor@example.com",
    status: "Confirmed",
    tags: ["Architecture", "EF Core 10"],
    autoTags: ["clean-slice"],
    leadScore: 68,
    company: "Helios Pay",
    jobTitle: "Staff Backend Dev",
    originPostSlug: "clean-slice-modular-monolith-boundaries",
    referrer: "https://github.com",
    utmSource: "github",
    utmMedium: "readme",
    utmCampaign: null,
    confirmedAtUtc: daysAgoIso(8),
    createdAtUtc: daysAgoIso(8, 2),
  },
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0003",
    email: "kenji.sato@example.com",
    status: "Confirmed",
    tags: ["React 19", "Design Systems"],
    autoTags: ["frontend", "md3"],
    leadScore: 54,
    company: "Kuro Studio",
    jobTitle: "Design Engineer",
    originPostSlug: "semantic-tailwind-v4-material-3",
    referrer: "https://x.com",
    utmSource: "x",
    utmMedium: "social",
    utmCampaign: null,
    confirmedAtUtc: daysAgoIso(11),
    createdAtUtc: daysAgoIso(11, 4),
  },
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0004",
    email: "meera.iyer@example.com",
    status: "Pending",
    tags: ["Security"],
    autoTags: ["security"],
    leadScore: 31,
    company: null,
    jobTitle: "Software Engineer",
    originPostSlug: "whitelisted-markdown-directives-no-mdx",
    referrer: "https://google.com",
    utmSource: "organic",
    utmMedium: "search",
    utmCampaign: null,
    confirmedAtUtc: null,
    createdAtUtc: daysAgoIso(0, 6),
  },
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0005",
    email: "david.muller@example.com",
    status: "Confirmed",
    tags: [".NET 10", "Caching"],
    autoTags: ["hybridcache"],
    leadScore: 79,
    company: "Alpen Cloud",
    jobTitle: "Architect",
    originPostSlug: "hybrid-cache-redis-l2-stampede-safe",
    referrer: "https://news.ycombinator.com",
    utmSource: "hackernews",
    utmMedium: "referral",
    utmCampaign: null,
    confirmedAtUtc: daysAgoIso(19),
    createdAtUtc: daysAgoIso(19, 3),
  },
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0006",
    email: "sofia.garcia@example.com",
    status: "Pending",
    tags: ["React 19"],
    autoTags: ["react19"],
    leadScore: 28,
    company: null,
    jobTitle: null,
    originPostSlug: "semantic-tailwind-v4-material-3",
    referrer: "direct",
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    confirmedAtUtc: null,
    createdAtUtc: daysAgoIso(1, 2),
  },
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffff0007",
    email: "alex.kim@example.com",
    status: "Unsubscribed",
    tags: ["Architecture"],
    autoTags: [],
    leadScore: 12,
    company: null,
    jobTitle: null,
    originPostSlug: null,
    referrer: null,
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    confirmedAtUtc: daysAgoIso(45),
    createdAtUtc: daysAgoIso(46),
  },
];

const apiKeys = [
  {
    id: "99999999-9999-4999-8999-999999990001",
    name: "CI OpenAPI Sync Bot",
    prefix: "ipt_live_9a2f",
    scopes: ["publishing:read", "discovery:read"],
    isRevoked: false,
    lastUsedAtUtc: daysAgoIso(0, 2),
    createdAtUtc: daysAgoIso(25),
  },
  {
    id: "99999999-9999-4999-8999-999999990002",
    name: "LLMs.txt Nightly Builder",
    prefix: "ipt_live_4c8e",
    scopes: ["discovery:read"],
    isRevoked: false,
    lastUsedAtUtc: daysAgoIso(0, 8),
    createdAtUtc: daysAgoIso(40),
  },
  {
    id: "99999999-9999-4999-8999-999999990003",
    name: "Legacy Zapier Webhook Key",
    prefix: "ipt_live_0f1d",
    scopes: ["audience:read"],
    isRevoked: true,
    lastUsedAtUtc: daysAgoIso(32),
    createdAtUtc: daysAgoIso(90),
  },
];

const opsHealth = {
  databaseStatus: "Healthy",
  redisStatus: "Healthy",
  outboxDeadLetterCount: 0,
  lastBackupAtUtc: daysAgoIso(0, 4),
  lastRestoreDrillStatus: "Passed",
};

let siteSettings = {
  siteTitle: "Inky Pinky Tech",
  tagline: "Interactive .NET 10, Web Security & Frontend Engineering Notebook",
  canonicalBaseUrl: "https://inkypinky.tech",
  defaultOgImageUrl: "https://inkypinky.tech/og-default.png",
  enableNewsletter: true,
  enableDiscoveryLlmsTxt: true,
};

const auditLogs = [
  {
    id: newUuid(),
    actorEmail: "aswin@inkypinky.tech",
    action: "Ops.BackupTriggered",
    resourceType: "SqlServerBackup",
    resourceId: "full-20261227-0400",
    status: "Success",
    traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
    occurredAtUtc: daysAgoIso(0, 4),
    diff: { backupMode: "FULL", storageKey: "[REDACTED]", checksumVerified: true },
  },
  {
    id: newUuid(),
    actorEmail: "maya@inkypinky.tech",
    action: "Ops.AuditLogsRead",
    resourceType: "AuditLog",
    resourceId: null,
    status: "Denied",
    traceId: "7f1c2e9a4b5d6c8e0f1a2b3c4d5e6f70",
    occurredAtUtc: daysAgoIso(0, 7),
    diff: { requiredRole: "TenantAdmin", actorRole: "ContentEditor" },
  },
  {
    id: newUuid(),
    actorEmail: "aswin@inkypinky.tech",
    action: "Rbac.ApiKeyRotated",
    resourceType: "ApiKey",
    resourceId: "ipt_live_9a2f",
    status: "Success",
    traceId: "88a1c3e5f7092b4d6e8f0a2c4e6f8a0c",
    occurredAtUtc: daysAgoIso(1, 3),
    diff: { secretHash: "[REDACTED]", scopes: ["publishing:read", "discovery:read"] },
  },
  {
    id: newUuid(),
    actorEmail: "raj@inkypinky.tech",
    action: "Publishing.PostUpdate",
    resourceType: "Post",
    resourceId: "closing-pre-parsing-rbac-net10",
    status: "Denied",
    traceId: "c0ffee112233445566778899aabbccdd",
    occurredAtUtc: daysAgoIso(1, 8),
    diff: { requiredRoles: ["TenantAdmin", "ContentEditor"], actorRole: "Viewer" },
  },
  {
    id: newUuid(),
    actorEmail: "maya@inkypinky.tech",
    action: "Publishing.PostPublished",
    resourceType: "Post",
    resourceId: "closing-pre-parsing-rbac-net10",
    status: "Success",
    traceId: "1234567890abcdef1234567890abcdef",
    occurredAtUtc: daysAgoIso(2, 4),
    diff: { status: { from: "Draft", to: "Published" } },
  },
  {
    id: newUuid(),
    actorEmail: "aswin@inkypinky.tech",
    action: "Settings.SiteUpdated",
    resourceType: "SiteSettings",
    resourceId: "ipt-primary",
    status: "Success",
    traceId: "deadbeef00112233445566778899aabb",
    occurredAtUtc: daysAgoIso(5, 1),
    diff: { enableDiscoveryLlmsTxt: { from: false, to: true }, webhookSecret: "[REDACTED]" },
  },
  {
    id: newUuid(),
    actorEmail: "system@inkypinky.tech",
    action: "Audience.ConfirmationSent",
    resourceType: "Subscriber",
    resourceId: "ananya.dev@example.com",
    status: "Success",
    traceId: "feedface99887766554433221100ffee",
    occurredAtUtc: daysAgoIso(3, 1),
    diff: { tokenHash: "[REDACTED]", channel: "OutboxEmail" },
  },
];

function recordAudit(actorEmail, action, resourceType, resourceId, status, traceId, diff) {
  auditLogs.unshift({
    id: newUuid(),
    actorEmail: actorEmail || "anonymous@unknown",
    action,
    resourceType,
    resourceId: resourceId ?? null,
    status,
    traceId: traceId || newTraceId(),
    occurredAtUtc: nowIso(),
    diff: diff ?? null,
  });
}

function toPostSummary(p) {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    coverImageUrl: p.coverImageUrl,
    status: p.status,
    accessTier: p.accessTier || "Public",
    categoryId: p.categoryId || null,
    categorySlug: p.categorySlug || null,
    readingTimeMinutes: p.readingTimeMinutes,
    seriesSlug: p.seriesSlug,
    tags: p.tags,
    publishedAtUtc: p.publishedAtUtc,
    updatedAtUtc: p.updatedAtUtc,
    hasInteractiveQuiz: p.hasInteractiveQuiz,
  };
}

function computeQualityReport(post) {
  const body = String(post.markdownBody || "");
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const metaLen = String(post.seoDescription || post.excerpt || "").trim().length;
  const openDirs = (body.match(/^:::[a-z]+/gm) || []).length;
  const closeDirs = (body.match(/^:::$/gm) || []).length;
  const emptyAlts = (body.match(/!\[\s*\]\([^)]+\)/g) || []).length;
  const checks = [
    {
      key: "title_slug",
      label: "Title & URL slug present",
      passed: String(post.title || "").length >= 3 && String(post.slug || "").length >= 2,
      severity: "Error",
      detail: "Valid headline and canonical slug configured.",
    },
    {
      key: "meta_length",
      label: "Meta description length (50–160 chars)",
      passed: metaLen >= 50 && metaLen <= 160,
      severity: "Warning",
      detail: `Currently ${metaLen} characters.`,
    },
    {
      key: "directive_syntax",
      label: "Learning directive syntax balanced",
      passed: openDirs === closeDirs,
      severity: "Error",
      detail: openDirs === closeDirs ? `${openDirs} directive block(s) properly closed.` : `Unbalanced ::: blocks (${openDirs}/${closeDirs}).`,
    },
    {
      key: "word_count",
      label: "Minimum word count (300+ words)",
      passed: wordCount >= 300,
      severity: "Warning",
      detail: `Currently ${wordCount} words.`,
    },
    {
      key: "missing_alt",
      label: "No images missing alt text",
      passed: emptyAlts === 0,
      severity: "Error",
      detail: emptyAlts === 0 ? "All inline images include descriptive alt text." : `${emptyAlts} image(s) missing alt text.`,
    },
  ];
  const passedCount = checks.filter((c) => c.passed).length;
  return {
    postId: post.id,
    passedCount,
    totalCount: checks.length,
    isReadyToPublish: passedCount === checks.length,
    wordCount,
    checks,
  };
}

function requireAuth(req, res, pathname) {
  const user = getSessionUser(req);
  if (!user) {
    sendProblem(
      res,
      401,
      "Authentication required",
      "Sign in at /bff/login to access this resource.",
      "AUTH_REQUIRED",
      pathname,
    );
    return null;
  }
  return user;
}

function requireRoles(req, res, pathname, allowedRoles, auditAction, resourceType) {
  const user = requireAuth(req, res, pathname);
  if (!user) return null;
  if (!allowedRoles.includes(user.role)) {
    const traceId = sendProblem(
      res,
      403,
      "Forbidden — Insufficient Role",
      `Role '${user.role}' (${user.name}) is not permitted to perform '${auditAction}'. Required: ${allowedRoles.join(" or ")}.`,
      "RBAC_FORBIDDEN",
      pathname,
    );
    recordAudit(user.email, auditAction, resourceType, null, "Denied", traceId, {
      requiredRoles: allowedRoles,
      actorRole: user.role,
    });
    return null;
  }
  return user;
}

// ---------------------------------------------------------------------------
// Styled /bff/login HTML page (DESIGN.md: Linen / Navy / Amber)
// ---------------------------------------------------------------------------
function renderLoginPage(returnUrl, currentUser) {
  const safeReturn = escapeHtml(returnUrl);
  const roleCards = Object.values(DEV_USERS)
    .map(
      (u) => `
      <form method="POST" action="/bff/login" class="role-form">
        <input type="hidden" name="role" value="${escapeHtml(u.role)}" />
        <input type="hidden" name="returnUrl" value="${safeReturn}" />
        <button type="submit" class="role-btn role-${escapeHtml(u.role)}">
          <span class="role-top">
            <span class="role-name">Sign in as ${escapeHtml(u.name)}</span>
            <span class="role-badge">${escapeHtml(u.role)}</span>
          </span>
          <span class="role-sub">${escapeHtml(u.label)} — ${escapeHtml(u.summary)}</span>
        </button>
      </form>`,
    )
    .join("\n");

  const activeBanner = currentUser
    ? `<div class="active-banner">
         Currently signed in as <strong>${escapeHtml(currentUser.name)}</strong>
         (<code>${escapeHtml(currentUser.role)}</code>).
         <a href="/bff/logout">Sign out</a>
       </div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Local Preview Sign-In — Inky Pinky Tech</title>
  <style>
    :root {
      --surface-canvas: #F1ECE3;
      --surface-card: #FAF7F2;
      --surface-chrome: #EAE3D5;
      --text-primary: #14213D;
      --text-muted: #4A5568;
      --border-subtle: #DDD5C7;
      --action-primary: #FFB020;
      --action-primary-fg: #14213D;
      --status-success: #15803D;
      --status-danger: #B91C1C;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--surface-canvas);
      color: var(--text-primary);
      font-family: Inter, system-ui, -apple-system, sans-serif;
      line-height: 1.5;
    }
    .card {
      width: min(560px, 100%);
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: 24px;
      padding: 32px;
      box-shadow: 0 12px 32px rgba(20, 33, 61, 0.08);
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      border-radius: 9999px;
      background: var(--surface-chrome);
      border: 1px solid var(--border-subtle);
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-primary);
      margin-bottom: 16px;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      background: var(--action-primary);
    }
    h1 {
      margin: 0 0 8px;
      font-family: "Plus Jakarta Sans", Inter, system-ui, sans-serif;
      font-size: 28px;
      line-height: 1.2;
      letter-spacing: -0.02em;
    }
    p.lead {
      margin: 0 0 24px;
      color: var(--text-muted);
      font-size: 15px;
    }
    .active-banner {
      margin-bottom: 18px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--surface-chrome);
      border: 1px solid var(--border-subtle);
      font-size: 13px;
    }
    .active-banner a {
      color: var(--status-danger);
      font-weight: 600;
      margin-left: 8px;
    }
    .roles {
      display: grid;
      gap: 12px;
    }
    .role-form { margin: 0; }
    .role-btn {
      width: 100%;
      text-align: left;
      padding: 16px 20px;
      border-radius: 18px;
      border: 1px solid var(--border-subtle);
      background: var(--surface-canvas);
      color: var(--text-primary);
      cursor: pointer;
      transition: transform 120ms ease, box-shadow 120ms ease, border-color 120ms ease;
    }
    .role-btn:hover {
      transform: translateY(-1px);
      border-color: var(--text-primary);
      box-shadow: 0 6px 16px rgba(20, 33, 61, 0.08);
    }
    .role-TenantAdmin {
      background: var(--action-primary);
      color: var(--action-primary-fg);
      border-color: #E59B14;
    }
    .role-TenantAdmin .role-sub {
      color: #1E2F54;
    }
    .role-TenantAdmin .role-badge {
      background: #14213D;
      color: #F1ECE3;
    }
    .role-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 4px;
    }
    .role-name {
      font-weight: 700;
      font-size: 15px;
    }
    .role-badge {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 9999px;
      background: var(--surface-chrome);
      color: var(--text-primary);
    }
    .role-sub {
      display: block;
      font-size: 13px;
      color: var(--text-muted);
    }
    .footer {
      margin-top: 22px;
      padding-top: 16px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;
      color: var(--text-muted);
    }
    .footer a {
      color: var(--text-primary);
      font-weight: 600;
      text-decoration: none;
    }
    .footer a:hover { text-decoration: underline; }
    code {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="eyebrow"><span class="dot"></span> PREVIEW BFF · localhost:${PORT}</div>
    <h1>Inky Pinky Tech Sign-In</h1>
    <p class="lead">
      Disposable local dev BFF session switcher. Pick a role to set the <code>HttpOnly</code>
      <code>${COOKIE_NAME}</code> cookie and return to <code>${safeReturn}</code>.
    </p>
    ${activeBanner}
    <div class="roles">
      ${roleCards}
    </div>
    <div class="footer">
      <span>Zero production code modified</span>
      <a href="/">← Back to public blog</a>
    </div>
  </main>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Request Router
// ---------------------------------------------------------------------------
async function handleRequest(req, res) {
  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const pathname = url.pathname;
  const method = (req.method || "GET").toUpperCase();

  // ---- BFF AUTH FLOW ----
  if (pathname === "/bff/login" && method === "GET") {
    const returnUrl = sanitizeReturnUrl(url.searchParams.get("returnUrl"));
    sendHtml(res, 200, renderLoginPage(returnUrl, getSessionUser(req)));
    return;
  }

  if (pathname === "/bff/login" && method === "POST") {
    const raw = await readBody(req);
    const params = new URLSearchParams(raw);
    const role = params.get("role") || "";
    const returnUrl = sanitizeReturnUrl(params.get("returnUrl"));
    if (!Object.prototype.hasOwnProperty.call(DEV_USERS, role)) {
      sendProblem(res, 400, "Invalid preview role", `Unknown role '${role}'.`, "INVALID_ROLE", pathname);
      return;
    }
    const cookie = `${COOKIE_NAME}=${encodeURIComponent(role)}; HttpOnly; Path=/; SameSite=Lax`;
    sendRedirect(res, returnUrl, { "Set-Cookie": cookie });
    return;
  }

  if (pathname === "/bff/user" && method === "GET") {
    const user = getSessionUser(req);
    if (!user) {
      sendProblem(res, 401, "Not signed in", "No active preview BFF session cookie.", "AUTH_REQUIRED", pathname);
      return;
    }
    sendJson(res, 200, [
      { type: "sub", value: user.sub },
      { type: "name", value: user.name },
      { type: "email", value: user.email },
      { type: "tenant_id", value: user.tenant_id },
      { type: "role", value: user.role },
      { type: "bff:logout_url", value: "/bff/logout" },
    ]);
    return;
  }

  if (pathname === "/bff/logout" && (method === "GET" || method === "POST")) {
    const clearCookie = `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
    sendRedirect(res, "/", { "Set-Cookie": clearCookie });
    return;
  }

  // ---- DISCOVERY (Public) ----
  if (pathname === "/api/v1/discovery/feed" && method === "GET") {
    const tag = url.searchParams.get("tag")?.toLowerCase();
    const series = url.searchParams.get("series")?.toLowerCase();
    const limit = Math.min(30, Math.max(1, Number(url.searchParams.get("limit") || 12)));
    let items = posts.filter((p) => p.status === "Published");
    if (tag) {
      items = items.filter((p) =>
        p.tags.some((t) => t.toLowerCase() === tag || t.toLowerCase().replace(/[^a-z0-9]+/g, "-") === tag),
      );
    }
    if (series) {
      items = items.filter((p) => (p.seriesSlug || "").toLowerCase() === series);
    }
    items = items
      .sort((a, b) => (b.publishedAtUtc || "").localeCompare(a.publishedAtUtc || ""))
      .slice(0, limit);
    sendJson(res, 200, { items: items.map(toPostSummary), nextCursor: null });
    return;
  }

  const relatedMatch = /^\/api\/v1\/discovery\/posts\/([^/]+)\/related$/.exec(pathname);
  if (relatedMatch && method === "GET") {
    const slug = decodeURIComponent(relatedMatch[1]);
    const limit = Math.min(6, Math.max(1, Number(url.searchParams.get("limit") || 3)));
    const source = posts.find((p) => p.slug === slug);
    const sourceTags = new Set(source ? source.tags : []);
    const candidates = posts
      .filter((p) => p.status === "Published" && p.slug !== slug)
      .map((p) => {
        const sharedTagCount = p.tags.filter((t) => sourceTags.has(t)).length;
        const ageDays = Math.max(1, (Date.now() - new Date(p.publishedAtUtc || Date.now()).getTime()) / 86_400_000);
        const score = Number(((sharedTagCount * 2.5 + 1) / Math.log10(ageDays + 10)).toFixed(2));
        return {
          id: p.id,
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          readingTimeMinutes: p.readingTimeMinutes,
          accessTier: p.accessTier || "Public",
          tags: p.tags,
          sharedTagCount,
          score,
          publishedAtUtc: p.publishedAtUtc,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    sendJson(res, 200, candidates);
    return;
  }

  if (pathname === "/api/v1/discovery/seo-health" && method === "GET") {
    sendJson(res, 200, {
      sitemapStatus: "Healthy",
      rssStatus: "Healthy",
      llmsTxtStatus: "Healthy",
      techArticleSchemaStatus: "Valid",
      personSchemaStatus: "Valid",
      authorName: "Aswin Rajan",
      authorRole: "Principal Software Engineer",
      sameAsLinks: [
        "https://github.com/inkypinkytech",
        "https://linkedin.com/in/aswinrajan",
      ],
    });
    return;
  }

  const publicPostMatch = /^\/api\/v1\/discovery\/posts\/([^/]+)$/.exec(pathname);
  if (publicPostMatch && method === "GET") {
    const slug = decodeURIComponent(publicPostMatch[1]);
    const redirectHit = redirects.find((r) => r.sourcePath === `/posts/${slug}`);
    if (redirectHit) {
      redirectHit.hitCount += 1;
      res.writeHead(301, { Location: redirectHit.targetPath });
      res.end();
      return;
    }
    const post = posts.find((p) => p.slug === slug && p.status === "Published");
    if (!post) {
      sendProblem(res, 404, "Article not found", `No published article found for slug '${slug}'.`, "POST_NOT_FOUND", pathname);
      return;
    }
    sendJson(res, 200, {
      ...toPostSummary(post),
      markdownBody: post.markdownBody,
      canonicalUrl: `${siteSettings.canonicalBaseUrl}/posts/${post.slug}`,
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
    });
    return;
  }

  if (pathname === "/api/v1/discovery/search" && method === "GET") {
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit") || 10)));
    if (!q) {
      sendJson(res, 200, []);
      return;
    }
    const results = [];
    for (const p of posts.filter((x) => x.status === "Published")) {
      const hay = `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({ id: p.id, title: p.title, slug: p.slug, kind: "Post", snippet: p.excerpt });
      }
    }
    for (const s of seriesList) {
      if (`${s.title} ${s.description}`.toLowerCase().includes(q)) {
        results.push({ id: s.id, title: s.title, slug: s.slug, kind: "Series", snippet: s.description });
      }
    }
    for (const pg of staticPages) {
      if (`${pg.title} ${pg.snippet}`.toLowerCase().includes(q)) {
        results.push(pg);
      }
    }
    sendJson(res, 200, results.slice(0, limit));
    return;
  }

  // ---- PUBLISHING (Taxonomy public GET; Posts/Redirects RBAC) ----
  if (pathname === "/api/v1/publishing/series" && method === "GET") {
    sendJson(
      res,
      200,
      seriesList.map((s) => ({
        ...s,
        postCount: posts.filter((p) => p.seriesSlug === s.slug && p.status !== "Archived").length,
      })),
    );
    return;
  }

  if (pathname === "/api/v1/publishing/categories" && method === "GET") {
    sendJson(res, 200, categories);
    return;
  }

  if (pathname === "/api/v1/publishing/categories" && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Publishing.CategoryCreate", "Category");
    if (!user) return;
    const body = await readJsonBody(req);
    if (!body.name || !body.slug) {
      sendProblem(res, 400, "Validation failed", "name and slug are required.", "VALIDATION_ERROR", pathname);
      return;
    }
    const created = {
      id: newUuid(),
      name: String(body.name),
      slug: String(body.slug),
      description: body.description ? String(body.description) : null,
      parentCategoryId: body.parentCategoryId ? String(body.parentCategoryId) : null,
      postCount: 0,
    };
    categories.push(created);
    sendJson(res, 201, created);
    return;
  }

  const postQualityMatch = /^\/api\/v1\/publishing\/posts\/([^/]+)\/quality-check$/.exec(pathname);
  if (postQualityMatch && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Publishing.QualityCheck", "Post")) return;
    const id = decodeURIComponent(postQualityMatch[1]);
    const post = posts.find((p) => p.id === id);
    if (!post) {
      sendProblem(res, 404, "Post not found", `Post '${id}' does not exist.`, "POST_NOT_FOUND", pathname);
      return;
    }
    sendJson(res, 200, computeQualityReport(post));
    return;
  }

  if (pathname === "/api/v1/publishing/tags" && method === "GET") {
    sendJson(res, 200, tagsList);
    return;
  }

  if (pathname === "/api/v1/publishing/posts" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Publishing.PostsList", "Post")) return;
    const status = url.searchParams.get("status");
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const seriesSlug = url.searchParams.get("seriesSlug");
    const tag = (url.searchParams.get("tag") || "").toLowerCase();
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));
    let items = [...posts];
    if (status) items = items.filter((p) => p.status === status);
    if (seriesSlug) items = items.filter((p) => p.seriesSlug === seriesSlug);
    if (tag) items = items.filter((p) => p.tags.some((t) => t.toLowerCase() === tag));
    if (search) {
      items = items.filter((p) => `${p.title} ${p.slug} ${p.excerpt}`.toLowerCase().includes(search));
    }
    items.sort((a, b) => b.updatedAtUtc.localeCompare(a.updatedAtUtc));
    sendJson(res, 200, { items: items.slice(0, limit).map(toPostSummary), nextCursor: null });
    return;
  }

  if (pathname === "/api/v1/publishing/posts" && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Publishing.PostCreate", "Post");
    if (!user) return;
    const body = await readJsonBody(req);
    if (!body.title || !body.slug || !body.excerpt || !body.markdownBody) {
      sendProblem(res, 400, "Validation failed", "Title, slug, excerpt, and markdownBody are required.", "VALIDATION_ERROR", pathname);
      return;
    }
    if (posts.some((p) => p.slug === body.slug)) {
      sendProblem(res, 409, "Duplicate slug", `A post with slug '${body.slug}' already exists.`, "SLUG_CONFLICT", pathname);
      return;
    }
    const created = {
      id: newUuid(),
      title: String(body.title),
      slug: String(body.slug),
      excerpt: String(body.excerpt),
      coverImageUrl: null,
      status: "Draft",
      readingTimeMinutes: Math.max(1, Math.round(String(body.markdownBody).split(/\s+/).length / 200)),
      seriesSlug: body.seriesSlug ?? null,
      tags: Array.isArray(body.tags) ? body.tags : [],
      publishedAtUtc: null,
      updatedAtUtc: nowIso(),
      hasInteractiveQuiz: String(body.markdownBody).includes(":::quiz"),
      seoTitle: null,
      seoDescription: null,
      ogImageUrl: null,
      scheduledForUtc: null,
      rowVersion: newRowVersion(),
      markdownBody: String(body.markdownBody),
    };
    posts.unshift(created);
    revisionsByPostId.set(created.id, [
      { id: newUuid(), versionNumber: 1, authorName: user.name, summary: "Initial draft created", createdAtUtc: nowIso() },
    ]);
    recordAudit(user.email, "Publishing.PostCreated", "Post", created.slug, "Success", newTraceId(), { title: created.title });
    sendJson(res, 201, created);
    return;
  }

  const postRevisionsMatch = /^\/api\/v1\/publishing\/posts\/([^/]+)\/revisions$/.exec(pathname);
  if (postRevisionsMatch && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Publishing.RevisionsRead", "PostRevision")) return;
    const id = decodeURIComponent(postRevisionsMatch[1]);
    sendJson(res, 200, revisionsByPostId.get(id) || []);
    return;
  }

  const postPublishMatch = /^\/api\/v1\/publishing\/posts\/([^/]+)\/publish$/.exec(pathname);
  if (postPublishMatch && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Publishing.PostPublish", "Post");
    if (!user) return;
    const id = decodeURIComponent(postPublishMatch[1]);
    const post = posts.find((p) => p.id === id);
    if (!post) {
      sendProblem(res, 404, "Post not found", `Post '${id}' does not exist.`, "POST_NOT_FOUND", pathname);
      return;
    }
    const body = await readJsonBody(req);
    if (body.scheduledForUtc) {
      post.status = "Scheduled";
      post.scheduledForUtc = body.scheduledForUtc;
    } else {
      post.status = "Published";
      post.publishedAtUtc = post.publishedAtUtc || nowIso();
      post.scheduledForUtc = null;
    }
    post.updatedAtUtc = nowIso();
    post.rowVersion = newRowVersion();
    const revs = revisionsByPostId.get(post.id) || [];
    revs.unshift({
      id: newUuid(),
      versionNumber: revs.length + 1,
      authorName: user.name,
      summary: `Status changed to ${post.status}`,
      createdAtUtc: nowIso(),
    });
    revisionsByPostId.set(post.id, revs);
    recordAudit(user.email, "Publishing.PostPublished", "Post", post.slug, "Success", newTraceId(), { status: post.status });
    sendJson(res, 200, post);
    return;
  }

  const postByIdMatch = /^\/api\/v1\/publishing\/posts\/([^/]+)$/.exec(pathname);
  if (postByIdMatch) {
    const id = decodeURIComponent(postByIdMatch[1]);
    const idx = posts.findIndex((p) => p.id === id);
    if (method === "GET") {
      if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Publishing.PostRead", "Post")) return;
      if (idx === -1) {
        sendProblem(res, 404, "Post not found", `Post '${id}' does not exist.`, "POST_NOT_FOUND", pathname);
        return;
      }
      sendJson(res, 200, posts[idx]);
      return;
    }
    if (method === "PUT") {
      const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Publishing.PostUpdate", "Post");
      if (!user) return;
      if (idx === -1) {
        sendProblem(res, 404, "Post not found", `Post '${id}' does not exist.`, "POST_NOT_FOUND", pathname);
        return;
      }
      const body = await readJsonBody(req);
      const post = posts[idx];
      post.title = body.title ?? post.title;
      post.slug = body.slug ?? post.slug;
      post.excerpt = body.excerpt ?? post.excerpt;
      post.markdownBody = body.markdownBody ?? post.markdownBody;
      post.seoTitle = body.seoTitle !== undefined ? body.seoTitle : post.seoTitle;
      post.seoDescription = body.seoDescription !== undefined ? body.seoDescription : post.seoDescription;
      if (Array.isArray(body.tags)) post.tags = body.tags;
      post.hasInteractiveQuiz = String(post.markdownBody).includes(":::quiz");
      post.updatedAtUtc = nowIso();
      post.rowVersion = newRowVersion();
      const revs = revisionsByPostId.get(post.id) || [];
      revs.unshift({
        id: newUuid(),
        versionNumber: revs.length + 1,
        authorName: user.name,
        summary: "Saved draft changes",
        createdAtUtc: nowIso(),
      });
      revisionsByPostId.set(post.id, revs);
      recordAudit(user.email, "Publishing.PostUpdated", "Post", post.slug, "Success", newTraceId(), { title: post.title });
      sendJson(res, 200, post);
      return;
    }
    if (method === "DELETE") {
      const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Publishing.PostDelete", "Post");
      if (!user) return;
      if (idx === -1) {
        sendProblem(res, 404, "Post not found", `Post '${id}' does not exist.`, "POST_NOT_FOUND", pathname);
        return;
      }
      const [removed] = posts.splice(idx, 1);
      recordAudit(user.email, "Publishing.PostDeleted", "Post", removed.slug, "Success", newTraceId(), { title: removed.title });
      res.writeHead(204);
      res.end();
      return;
    }
  }

  if (pathname === "/api/v1/publishing/redirects" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Publishing.RedirectsList", "Redirect")) return;
    sendJson(res, 200, redirects);
    return;
  }

  if (pathname === "/api/v1/publishing/redirects" && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Publishing.RedirectCreate", "Redirect");
    if (!user) return;
    const body = await readJsonBody(req);
    if (!body.sourcePath || !body.targetPath) {
      sendProblem(res, 400, "Validation failed", "sourcePath and targetPath are required.", "VALIDATION_ERROR", pathname);
      return;
    }
    const created = {
      id: newUuid(),
      sourcePath: String(body.sourcePath),
      targetPath: String(body.targetPath),
      statusCode: 301,
      hitCount: 0,
      createdAtUtc: nowIso(),
    };
    redirects.unshift(created);
    recordAudit(user.email, "Publishing.RedirectCreated", "Redirect", created.sourcePath, "Success", newTraceId(), { targetPath: created.targetPath });
    sendJson(res, 201, created);
    return;
  }

  // ---- MEDIA ----
  if (pathname === "/api/v1/media/assets" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Media.AssetsList", "MediaAsset")) return;
    sendJson(res, 200, { items: mediaAssets, nextCursor: null });
    return;
  }

  if (pathname === "/api/v1/media/assets" && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Media.AssetUpload", "MediaAsset");
    if (!user) return;
    const created = {
      id: newUuid(),
      fileName: `uploaded-asset-${mediaAssets.length + 1}.svg`,
      contentType: "image/svg+xml",
      sizeBytes: 12480,
      altText: "Simulated upload asset",
      url: svgDataUri("New Asset", "Uploaded via Preview Vault", "#4ADE80"),
      isSanitizedSvg: true,
      createdAtUtc: nowIso(),
    };
    mediaAssets.unshift(created);
    recordAudit(user.email, "Media.AssetUploaded", "MediaAsset", created.fileName, "Success", newTraceId());
    sendJson(res, 201, created);
    return;
  }

  // ---- AUDIENCE ----
  if (pathname === "/api/v1/audience/subscribe" && method === "POST") {
    const body = await readJsonBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      sendProblem(res, 400, "Invalid email", "Provide a valid email address.", "VALIDATION_ERROR", pathname);
      return;
    }
    if (!subscribers.some((s) => s.email === email)) {
      subscribers.unshift({
        id: newUuid(),
        email,
        status: "Pending",
        tags: ["Newsletter"],
        confirmedAtUtc: null,
        createdAtUtc: nowIso(),
      });
    }
    sendJson(res, 202, { message: "Check your inbox to confirm your subscription." });
    return;
  }

  if (pathname === "/api/v1/audience/subscribers" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Audience.SubscribersList", "Subscriber")) return;
    const status = url.searchParams.get("status");
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    let items = [...subscribers];
    if (status) items = items.filter((s) => s.status === status);
    if (search) items = items.filter((s) => s.email.toLowerCase().includes(search));
    sendJson(res, 200, { items, nextCursor: null });
    return;
  }

  if (pathname === "/api/v1/audience/inquiries" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Audience.InquiriesList", "ContactInquiry")) return;
    const status = url.searchParams.get("status");
    let items = [...inquiries];
    if (status) items = items.filter((i) => i.status === status);
    sendJson(res, 200, items);
    return;
  }

  if (pathname === "/api/v1/audience/inquiries" && method === "POST") {
    const body = await readJsonBody(req);
    if (!body.name || !body.email || !body.subject || !body.message) {
      sendProblem(res, 400, "Validation failed", "All contact fields are required.", "VALIDATION_ERROR", pathname);
      return;
    }
    const created = {
      id: newUuid(),
      name: String(body.name),
      email: String(body.email),
      subject: String(body.subject),
      message: String(body.message),
      status: "New",
      createdAtUtc: nowIso(),
    };
    inquiries.unshift(created);
    sendJson(res, 202, { message: "Inquiry received." });
    return;
  }

  const inquiryMatch = /^\/api\/v1\/audience\/inquiries\/([^/]+)$/.exec(pathname);
  if (inquiryMatch && method === "PATCH") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor"], "Audience.InquiryUpdate", "ContactInquiry");
    if (!user) return;
    const id = decodeURIComponent(inquiryMatch[1]);
    const item = inquiries.find((i) => i.id === id);
    if (!item) {
      sendProblem(res, 404, "Inquiry not found", `Inquiry '${id}' does not exist.`, "INQUIRY_NOT_FOUND", pathname);
      return;
    }
    const body = await readJsonBody(req);
    if (["New", "Replied", "Closed"].includes(body.status)) {
      const prev = item.status;
      item.status = body.status;
      recordAudit(user.email, "Audience.InquiryUpdated", "ContactInquiry", item.email, "Success", newTraceId(), { status: { from: prev, to: item.status } });
    }
    sendJson(res, 200, item);
    return;
  }

  // ---- ANALYTICS ----
  if (pathname === "/api/v1/analytics/events" && method === "POST") {
    sendJson(res, 202, { accepted: true });
    return;
  }

  if (pathname === "/api/v1/analytics/dashboard" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin", "ContentEditor", "Viewer"], "Analytics.DashboardRead", "Analytics")) return;
    const days = Number(url.searchParams.get("days") || 30);
    const scale = days === 7 ? 0.28 : days === 90 ? 2.65 : 1;
    sendJson(res, 200, {
      totalViews: Math.round(14820 * scale),
      uniqueReaders: Math.round(9340 * scale),
      confirmedSubscribers: subscribers.filter((s) => s.status === "Confirmed").length,
      openInquiries: inquiries.filter((i) => i.status === "New").length,
      topPosts: [
        { slug: "closing-pre-parsing-rbac-net10", title: "Closing Pre-Parsing RBAC Gaps in .NET 10 Minimal APIs", views: Math.round(4820 * scale), avgCompletionRate: 0.78 },
        { slug: "clean-slice-modular-monolith-boundaries", title: "Clean Slice Modular Monolith: Two Projects Per Boundary", views: Math.round(3510 * scale), avgCompletionRate: 0.72 },
        { slug: "ef-core-10-named-query-filters", title: "EF Core 10 Named Query Filters for Bulletproof Tenant Isolation", views: Math.round(2840 * scale), avgCompletionRate: 0.69 },
        { slug: "whitelisted-markdown-directives-no-mdx", title: "Whitelisted Markdown Directives Without MDX Execution Risk", views: Math.round(1990 * scale), avgCompletionRate: 0.81 },
      ],
    });
    return;
  }

  // ---- SITE SETTINGS ----
  if (pathname === "/api/v1/settings/site" && method === "GET") {
    sendJson(res, 200, siteSettings);
    return;
  }

  if (pathname === "/api/v1/settings/site" && method === "PUT") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin"], "Settings.SiteUpdate", "SiteSettings");
    if (!user) return;
    const body = await readJsonBody(req);
    siteSettings = {
      siteTitle: String(body.siteTitle ?? siteSettings.siteTitle),
      tagline: String(body.tagline ?? siteSettings.tagline),
      canonicalBaseUrl: String(body.canonicalBaseUrl ?? siteSettings.canonicalBaseUrl),
      defaultOgImageUrl: body.defaultOgImageUrl !== undefined ? body.defaultOgImageUrl : siteSettings.defaultOgImageUrl,
      enableNewsletter: Boolean(body.enableNewsletter ?? siteSettings.enableNewsletter),
      enableDiscoveryLlmsTxt: Boolean(body.enableDiscoveryLlmsTxt ?? siteSettings.enableDiscoveryLlmsTxt),
    };
    recordAudit(user.email, "Settings.SiteUpdated", "SiteSettings", TENANT_ID, "Success", newTraceId(), { siteTitle: siteSettings.siteTitle });
    sendJson(res, 200, siteSettings);
    return;
  }

  // ---- RBAC (TenantAdmin ONLY) ----
  if (pathname === "/api/v1/rbac/api-keys" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin"], "Rbac.ApiKeysList", "ApiKey")) return;
    sendJson(res, 200, apiKeys);
    return;
  }

  const revokeKeyMatch = /^\/api\/v1\/rbac\/api-keys\/([^/]+)\/revoke$/.exec(pathname);
  if (revokeKeyMatch && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin"], "Rbac.ApiKeyRevoke", "ApiKey");
    if (!user) return;
    const id = decodeURIComponent(revokeKeyMatch[1]);
    const key = apiKeys.find((k) => k.id === id);
    if (!key) {
      sendProblem(res, 404, "API key not found", `API key '${id}' does not exist.`, "API_KEY_NOT_FOUND", pathname);
      return;
    }
    key.isRevoked = true;
    recordAudit(user.email, "Rbac.ApiKeyRevoked", "ApiKey", key.prefix, "Success", newTraceId(), { secretHash: "[REDACTED]", isRevoked: true });
    sendJson(res, 200, key);
    return;
  }

  // ---- OPS & AUDIT LOGS (TenantAdmin ONLY) ----
  if (pathname === "/api/v1/ops/health-summary" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin"], "Ops.HealthSummaryRead", "OpsHealth")) return;
    sendJson(res, 200, opsHealth);
    return;
  }

  if (pathname === "/api/v1/ops/backups/trigger" && method === "POST") {
    const user = requireRoles(req, res, pathname, ["TenantAdmin"], "Ops.BackupTriggered", "SqlServerBackup");
    if (!user) return;
    opsHealth.lastBackupAtUtc = nowIso();
    opsHealth.lastRestoreDrillStatus = "Passed";
    recordAudit(user.email, "Ops.BackupTriggered", "SqlServerBackup", `manual-${Date.now()}`, "Success", newTraceId(), { storageKey: "[REDACTED]", mode: "MANUAL_PREVIEW" });
    sendJson(res, 202, { status: "Completed", ...opsHealth });
    return;
  }

  if (pathname === "/api/v1/ops/audit-logs" && method === "GET") {
    if (!requireRoles(req, res, pathname, ["TenantAdmin"], "Ops.AuditLogsRead", "AuditLog")) return;
    const action = (url.searchParams.get("action") || "").trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 50)));
    let items = [...auditLogs];
    if (action) items = items.filter((a) => a.action.toLowerCase().includes(action));
    sendJson(res, 200, { items: items.slice(0, limit), nextCursor: null });
    return;
  }

  // ---- Fallback 404 ----
  sendProblem(res, 404, "Endpoint not found", `Preview BFF does not handle ${method} ${pathname}.`, "NOT_FOUND", pathname);
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    if (err && err.message === "PAYLOAD_TOO_LARGE") {
      sendProblem(res, 413, "Payload too large", "Request exceeded preview body limit.", "PAYLOAD_TOO_LARGE", req.url || "/");
      return;
    }
    sendProblem(res, 500, "Preview server error", err instanceof Error ? err.message : "Unexpected error", "PREVIEW_ERROR", req.url || "/");
  });
});

server.listen(PORT, HOST, () => {
  console.log(`\n  Inky Pinky Tech — Disposable Preview BFF+API Server`);
  console.log(`  Listening: http://localhost:${PORT}`);
  console.log(`  Sign-In:   http://localhost:${PORT}/bff/login?returnUrl=/admin`);
  console.log(`  Session:   http://localhost:${PORT}/bff/user`);
  console.log(`  Logout:    http://localhost:${PORT}/bff/logout\n`);
});
