---
applyTo: "ui/**/*.{ts,tsx,css}"
---
# React 19 + TypeScript Frontend Rules (Pillars 2 & 7)
1. Read root DESIGN.md first: all colors, spacing, typography, and component states must match DESIGN.md and
tokens.css.
2. Strict Semantic Colors Only: default Tailwind palettes are disabled (--color-*: initial;). Use ONLY semantic tokens
bridged via @theme inline.
3. Base UI (@base-ui/react) — NOT Radix: use render prop (NEVER asChild), Dialog.Backdrop/Dialog.Popup, initialFocus,
Tabs.Tab/Panel, and data-[starting-style]/[data-ending-style]. Pair with react-day-picker for calendars.
4. Sticky & Modal Physics: NEVER place overflow-hidden on ancestors of sticky headers/sidebars (use overflow-x-clip);
keep AppShell/WizardShell chrome on bg-surface-chrome; size dialogs with explicit fluid widths w-[min(42rem,calc(100vw-2rem))].
5. 5-State & WCAG 2.2 AA Mandate: every view must implement Populated (long-string safe + tabular-nums), Loading
skeleton, Empty CTA, Error (ProblemDetails + traceId), and RBAC states with >= 4.5:1 text & >= 3:1 border contrast.
6. Bulletproof Unidirectional Topology: shared -> features -> app strictly. NEVER import sibling features or create
feature index.ts barrels.
7. OpenAPI 3.1 Contract Sync: consume backend APIs strictly via $api (openapi-fetch + openapi-react-query) typed from
src/api/generated/v1.d.ts. NEVER hand-write backend DTOs; validate forms with Zod .strip().
8. 4-Bucket State Discipline: TanStack Query (server), TanStack Router Zod search params (filters/cursors), React Hook
Form + Zod (forms), Zustand (ephemeral app-shell UI chrome ONLY).
9. React 19 + React Compiler 1.0: avoid manual React.memo/useMemo/useCallback without profiling proof; obey strict
eslint-plugin-react-you-might-not-need-an-effect.
10. Duende BFF & Zero Runtime Mocks: api/client.ts injects X-CSRF: 1 and parses RFC 9457 ApiProblemError; NEVER store
auth tokens in localStorage; NEVER add MSW/mock switches in src/main.tsx (MSW v2 is Vitest-only).
