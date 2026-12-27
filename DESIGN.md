# DESIGN.md — Inky Pinky Tech Visual Constitution (Material Design 3 × 60-30-10)

## 1. Visual Identity & Dual Density
- **Style:** Material Design 3 (Material You) — expressive pill buttons/chips (`9999px`), tonal surfaces, crisp `1px` outlines, soft Material elevation, tactile micro-interactions.
- **Public Blog & Portfolio:** Airy, modern, playful interactive learning canvas (17–18px Inter body, Plus Jakarta Sans display headings, JetBrains Mono code/quizzes).
- **Admin CMS & CRM (`/admin`):** High-clarity productivity ledger using the exact same color tokens (14px Inter body, JetBrains Mono `tabular-nums` for all tables/KPIs/timestamps).

## 2. Locked 60-30-10 Semantic Tokens (WCAG 2.2 AA / AAA)
| Semantic Role | Light Mode (Default) | Dark Mode (`.dark`) | Usage |
|---|---|---|---|
| `--surface-canvas` (60%) | `#F1ECE3` (Linen) | `#0E172B` (Midnight Navy) | Page background & reading canvas |
| `--surface-card` | `#FAF7F2` (Soft Linen) | `#14213D` (Brand Navy) | Elevated Material cards, tables, quiz cards, modals |
| `--surface-chrome` | `#EAE3D5` (Tonal Linen) | `#111C33` (Deep Navy Rail) | Synced sticky Top App Bar & Admin Navigation Rail |
| `--surface-code` | `#14213D` (Navy) | `#090F1D` (Obsidian Navy) | Code blocks, steppers, dark feature banners |
| `--text-primary` (30%) | `#14213D` (Navy) | `#F1ECE3` (Linen) | Headings & primary copy |
| `--text-muted` | `#4A5568` | `#B8C1D1` | Metadata, captions, secondary labels |
| `--border-subtle` | `#DDD5C7` | `#243456` | Card outlines, dividers, inputs |
| `--action-primary` (10%) | `#FFB020` (Amber) | `#FFB020` (Amber) | Primary pill CTAs, active progress bars, quiz rings, FABs |
| `--action-primary-fg` | `#14213D` (Navy, 7.9:1 AAA) | `#14213D` (Navy, 7.9:1 AAA) | MANDATORY text/icon color on Amber (NEVER white) |
| `--status-success` | `#15803D` | `#4ADE80` | Published status, quiz correct, healthy probes |
| `--status-danger` | `#B91C1C` | `#F87171` | Destructive actions, RFC 9457 errors, 403/409 |

## 3. Non-Negotiable Layout & Component Laws
1. **Strict Semantic Tailwind v4:** Wipe default palette (`--color-*: initial;` before `@theme inline`). Zero raw hue classes (`bg-blue-500`, `text-gray-700`).
2. **Owned Base UI (`@base-ui/react`):** Use `render` prop (NEVER Radix `asChild`), `Dialog.Backdrop`/`Dialog.Popup`, `body { position: relative; }`, `#root { isolation: isolate; }`.
3. **Sticky & Modal Physics:** NEVER put `overflow-hidden` on ancestors of sticky headers/sidebars (use `overflow-x-clip`). Keep Admin Top Bar + Left Rail synced on `bg-surface-chrome`. Size modals with explicit fluid widths `w-[min(42rem,calc(100vw-2rem))]` (md default — NEVER bare `max-w-2xl`).
4. **5-State UI Mandate:** Every data-driven screen implements Populated (long-string safe), Loading skeleton, Empty CTA, Error (RFC 9457 `ProblemDetails` + copyable `traceId`), and RBAC Read-Only/Forbidden.