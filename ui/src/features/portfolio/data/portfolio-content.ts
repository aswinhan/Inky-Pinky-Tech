export interface AuthorMetric {
  value: string;
  label: string;
  detail: string;
}

export interface ProjectCaseStudy {
  id: string;
  title: string;
  tagline: string;
  description: string;
  impact: string;
  stack: string[];
  repoLabel: string;
}

export interface UsesCategory {
  id: string;
  title: string;
  items: { name: string; role: string }[];
}

export const AUTHOR_METRICS: AuthorMetric[] = [
  {
    value: "10+",
    label: "Years Shipping",
    detail: ".NET, React, distributed systems",
  },
  {
    value: "5",
    label: "Clean Slice Modules",
    detail: "Schema-isolated modular monolith",
  },
  {
    value: "0",
    label: "Tokens in Storage",
    detail: "Duende BFF __Host- cookies only",
  },
  {
    value: "7.9:1",
    label: "WCAG AAA Contrast",
    detail: "Deep Navy on Amber accent system",
  },
];

export const PROJECT_CASE_STUDIES: ProjectCaseStudy[] = [
  {
    id: "inky-pinky-platform",
    title: "Inky Pinky Tech Publishing Platform",
    tagline: "Interactive Engineering Blog & CMS",
    description:
      "Clean Slice .NET 10 modular monolith paired with a React 19 SPA, safe Markdown AST learning directives, and dynamic BFF SEO injection.",
    impact: "Zero raw HTML execution surface and instant /llms.txt discovery export.",
    stack: [".NET 10", "EF Core 10", "React 19", "Base UI", "Tailwind v4"],
    repoLabel: "Architecture Walkthrough",
  },
  {
    id: "duende-bff-guard",
    title: "Zero-Token BFF Auth Boundary",
    tagline: "Hardened Same-Origin Edge Gateway",
    description:
      "Duende BFF + YARP reverse proxy enforcing global FallbackPolicy, X-CSRF: 1 headers, and pre-parsing RBAC 403 responses before stream binding.",
    impact: "Eliminated XSS token theft vectors across admin and publishing routes.",
    stack: ["Duende BFF", "YARP", "OpenTelemetry", "ASP.NET Core"],
    repoLabel: "Security Blueprint",
  },
  {
    id: "hybrid-cache-pipeline",
    title: "HybridCache + Redis L2 Read Layer",
    tagline: "Predictable Low-Latency Feeds",
    description:
      "Vanilla HybridCache layered with Redis L2 invalidation tags, keyset pagination, and Aspire-orchestrated integration tests backed by Respawn.",
    impact: "Sub-20ms cached public feed reads with deterministic invalidation on publish.",
    stack: ["HybridCache", "Redis", "SQL Server 2025", "Aspire"],
    repoLabel: "Performance Study",
  },
];

export const USES_CATEGORIES: UsesCategory[] = [
  {
    id: "backend",
    title: "Backend & Data",
    items: [
      { name: ".NET 10 LTS", role: "Minimal APIs & Clean Slice modular monolith" },
      { name: "EF Core 10", role: "Named Query Filters & strict schema isolation" },
      { name: "SQL Server 2025", role: "Primary transactional store with keyset paging" },
      { name: "HybridCache + Redis", role: "L1/L2 caching with tag-based eviction" },
    ],
  },
  {
    id: "frontend",
    title: "Frontend & UI",
    items: [
      { name: "React 19 + Compiler", role: "Pure Vite SPA with strict TypeScript" },
      { name: "Base UI (@base-ui/react)", role: "Accessible unstyled dialogs, tabs & switches" },
      { name: "Tailwind v4", role: "Semantic-only 60-30-10 design token system" },
      { name: "TanStack Router & Query", role: "URL-synced filters & server-state caching" },
    ],
  },
  {
    id: "security",
    title: "Security & Quality",
    items: [
      { name: "Duende BFF + YARP", role: "Cookie-only auth with X-CSRF enforcement" },
      { name: "Zod .strip() + RHF", role: "Strict form schemas & RFC 9457 error binding" },
      { name: "Vitest + MSW v2 + axe", role: "Integration, API contract & a11y testing" },
      { name: "NetArchTest + Respawn", role: "Automated slice boundaries & DB test resets" },
    ],
  },
];
