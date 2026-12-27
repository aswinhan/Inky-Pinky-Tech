# ADR-0003: Markdown-First Authoring With Whitelisted Interactive Learning Directives

- **Status:** Accepted
- **Date:** 2026-12-24
- **Risk Tier:** Tier 2 (Content Model & XSS Boundary)

## 1. Context & Problem Statement
Inky Pinky Tech must feel modern, fun, and genuinely interactive for developers learning full-stack concepts—supporting inline quizzes, step-by-step code walkthroughs, comparison callouts, and Mermaid diagrams—without allowing arbitrary JSX/HTML execution inside blog posts (which creates Stored XSS risks and breaks RSS/`llms.txt` portability).

## 2. Decision Outcome
Store canonical article content as **GitHub-Flavored Markdown** extended with a strictly whitelisted set of container directives (`:::tip`, `:::warning`, `:::quiz`, `:::steps`, `:::compare`, `:::takeaway`). Parse Markdown into a safe AST (with raw inline HTML stripped/sanitized) and map whitelisted directive nodes to owned React 19 + Base UI interactive learning components.

## 3. Consequences
- **Positive:** Clean Git/revision diffs, instant plain-Markdown export for `/llms-full.txt` and `/rss.xml`, zero MDX `eval`/RCE surface, and playful interactive learning UX (quizzes, steppers, copyable code tabs, reading streaks).
- **Negative & Mitigation:** Authors are constrained to registered interactive widgets rather than ad-hoc JS scripts per post; mitigated by designing 6 flexible, composable learning widgets in Pillar 2.

## 4. Deterministic Enforcement
Unit + Vitest tests verifying raw `<script>` / `onerror` payloads inside Markdown or quiz directives are neutralized completely.