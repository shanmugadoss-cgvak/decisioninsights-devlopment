# 04 — Technical Architecture

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | Frontend architecture, frontend / backend responsibilities, state and polling, mock strategy, authentication, security, accessibility and configuration |
| **Version** | 1.7 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (30 Nov 2026): repository decided — the app is in `webapp/` in this repository (`Q27`); mock data rule per A11 · 0.3 (30 Nov 2026): M0 project setup — pinned versions (§4.4), environment variables (§13) · 0.4 (1 Dec 2026): M3 Sign in built — service-level mocks in the browser and MSW in tests (§8), mock switches in use (§8.3, §13), sign-in behaviour as built (§9), packages added (§4.4) · 0.5 (1 Dec 2026): no Demo accounts panel — `mocks/dev/` and its build marker removed (§8.2, §13) · 0.6 (1 Dec 2026): M4 Dashboard built — packages (§4.4: TanStack Query, date-fns, no sonner), Dashboard URL state (§6), query setup (§7.1), expired-session sign-out (§9) · 0.7 (1 Dec 2026): M5a — Radix Popover (§4.4), bundle size over budget by about 11 kB (§4.4), claim queries (§7.1) · 0.8 (1 Dec 2026): M5b — conversation / documents queries (§7.1); bundle size about 15 kB over (§4.4) · 0.9 (1 Dec 2026): M6 — notes query and optimistic save (§7.1); bundle size re-measured · 1.0 (1 Dec 2026): M7 — analysis query and lazy drawer (§7.1); bundle size re-measured · 1.1 (1 Dec 2026): M8a — the rail reads claim, reflection and shared notes (§7.1); bundle re-measured · 1.2 (1 Dec 2026): M8b — history query (§7.1); the previous-week switch (§8.3); bundle re-measured · 1.3 (2 Dec 2026): M8c — react-pdf 11.1.0 / pdfjs-dist 6.5.438 (§4.4), audit note, bundle, document query (§7.1) · 1.4 (2 Dec 2026): M9a: reflection polling and actions as built (§7.1), VITE_MOCK_REFLECTION_REPLY_MS (§8.3, §13), bundle · 1.5 (2 Dec 2026): M9b: polling while a call window is open, the server's call-back date, call scenarios (§7.1); bundle size · 1.6 (2 Dec 2026): §7.4 autosave as built (M10a: timer, write queue, 412 reapply, 409); bundle size M10a · 1.7 (2 Dec 2026): §7.4 Complete as built (M10b: Idempotency-Key, refresh, readOnly locks the claim); §8.2 shared mock store; bundle size M10b |
| **Date** | 30 November 2026 |
| **Status** | Draft for review — **technical lead review required** |
| **Based on** | PRD v0.1 §8–§9; Frontend Technical Specification v0.1 §2–§6 (where the PRD does not supersede it); Reading Guide (system and data sources) |
| **Related documents** | [06 API Contracts](06-api-contracts.md) · [07 Data Models](07-data-models.md) · [08 Coding Standards](08-coding-standards.md) · [09 Testing Strategy](09-testing-strategy.md) |

> **In plain words**
>
> This document explains **how the app is built**. The frontend is a website written in React and TypeScript that runs in the adjudicator's browser. It talks to a Python backend (built by another developer) through one API made just for this screen (the "BFF").
>
> The most important rules:
> - the **server decides** when a claim is locked, when a deadline has passed, and what was decided — the browser only shows it
> - nothing sensitive is kept in the browser
>
> **What to review:** a technical lead checks the tools, the structure and the responsibilities. You should check Section 3 (who does what) and Section 8 (mock approach).

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

---

## 1. Architecture principles

1. **Rebuild, not redesign:** the React app matches the approved prototype and Design v1.3 (`DI-UI-01`).
2. **The server owns the truth:**
   - the reflection status
   - deadlines and call windows
   - the decision lock
   - drafts, submissions and the determination

   The UI derives and displays; it never decides that a deadline has passed (PRD §8.3).
3. **The AI recommends, the adjudicator decides:** every decision is an explicit action; overrides are recorded ([02 §7.3](02-prd.md#73-product-rules-kept-from-the-source-prd-not-compliance-standards)).
4. **Built to absorb backend change:**
   - one API module and one mapper per resource
   - zod schemas
   - a per-resource mock switch (PRD §8.5)
5. **Secure and private by default:**
   - tokens in memory only
   - no PII in URLs or browser storage
   - text rendered as text
   - no runtime CDN
6. **Accessible by construction:** WCAG 2.2 AA with APG patterns, using restyled Radix primitives.
7. **One feature at a time, mocks first** ([10](10-development-roadmap.md)).

## 2. System context

*(RG "How to read"; Spec §5.1, §5.7 — Confirmed unless marked.)*

```
Adjudicator's browser
  └─ DecisionInsights SPA (React, static files on a staff-only origin)
        │ HTTPS, Bearer token, X-Request-Id
        ▼
  Adjudicator BFF  {VITE_API_BASE_URL}/api/v1/adjudicator   (CG-VAK, Python)
        │ calls our services (/v1 …)
        ├─ Session store (Firestore): InsightPackage (LLD v2.0) and transcript
        ├─ Adjudicator database (Cloud SQL): queue, pins, notes, questions, decisions, drafts
        ├─ Identity store (Firestore): names (restored only for the assigned adjudicator)
        ├─ Document storage (+ scanning)
        └─ Agency feeds (Agency feed items: filed date, SSN last four, employer, amount, due date, timeline, history)

ClaimInsights (claimant app) ── shares the reflection API (questions out, answers back)  (Q13, Q31)
Agency identity provider ── OIDC SSO with MFA at MVP (JWT login against the API for the POC)
```

- The browser **never** calls the `/v1` POC endpoints directly; the BFF returns screen-shaped JSON.
- The BFF derives the AI content from the InsightPackage (Spec §5.7). Some values have no package source and come from agency data or agreed rules: readiness, the timeline, the evidence table, history, priority and due date, amount, employer, and question suggestions.

## 3. Frontend and backend responsibilities

| Concern | Frontend (React) | Backend (Python BFF) |
|---|---|---|
| Screens, look, wording, accessibility | ✔ | — |
| Auth | Holds the token in memory; refresh flow; route guards (UX only) | Issues JWTs (POC) / validates OIDC tokens (MVP); **enforces role and assigned-claim access on every call** |
| Queue, search, sort, paging | Sends parameters; shows results | Filters, sorts, pages, counts |
| Claim file content | Displays; maps DTO → UI model | Builds from the InsightPackage and agency data |
| Attention flags | Resolve UI, optimistic update | Stores the resolution; `409` if already closed |
| Reflection workflow | Composer, countdown display, polling | **Status machine, deadlines, call window, attempt limit, auto-close, `decisionLocked`**, delivery to ClaimInsights, follow-up questions |
| Decision | Edit buffers, autosave, submit, Complete | Draft versioning (`ETag` / `If-Match`), submit validation, the determination (idempotent), override records |
| Notes, pins, responses viewed | UI, optimistic | Storage per adjudicator |
| Documents | Viewer; fetch as blob | Storage, scanning, content endpoint |
| Audit | Sends `X-Request-Id` | **Records every state-changing action** (`DI-NFR-12`) |
| Security headers | CSP-compatible code | Headers on the API; the host sets the SPA headers |

## 4. Technology stack

*(PRD §8.1 — Confirmed; it supersedes Spec §2 where they differ.)*

### 4.1 Core

| Package | Purpose |
|---|---|
| React 19, React DOM | UI |
| TypeScript 5 (strict) | Typed components and API contract |
| Vite | Dev server and build (code splitting, hashed assets) |
| React Router 7 | Routes, guards, lazy routes |
| TanStack Query 5 | All server data: caching, polling, retries, invalidation, optimistic updates |
| axios | One shared HTTP client |
| zod | Request and response schemas; types via `z.infer` |
| react-hook-form + `@hookform/resolvers` | Forms (notes, resolve, reasoning, questions, call responses) |
| A per-claim React context **or** a small Zustand store | Unsaved cross-widget state (reflection composer, decision edit buffers). **No Redux** (supersedes Spec §2.1, §3.4) |
| date-fns + `@date-fns/tz` | Dates, countdowns, "Today" / "Tomorrow" in America/New_York |
| i18next + react-i18next | All copy in resource files; English at launch |
| lodash-es (per function) | `debounce`, `throttle`, `orderBy`, `isEqual` where needed (Spec §2.1) |

### 4.2 UI and styling

| Package | Purpose |
|---|---|
| Tailwind CSS 4 (`@tailwindcss/vite`) | Utilities; tokens in `@theme` |
| shadcn/ui on Radix (dialog, tabs, collapsible, tooltip, popover, checkbox, radio group, select, command) | Accessible primitives, restyled to the prototype (`DI-UI-03`) |
| clsx + tailwind-merge (`cn()`) | Conditional class names |
| lucide-react | Icons (`DI-UI-05`) |
| `@fontsource-variable/manrope` | Local font (`DI-UI-04`) |
| sonner | Toasts (restyled) |
| react-pdf (pdf.js, self-hosted worker) | Document viewer, lazy-loaded |

### 4.3 Tooling and quality

| Tool | Purpose |
|---|---|
| ESLint 9 (`typescript-eslint`, `react-hooks`, `jsx-a11y`), Prettier 3 (Tailwind class ordering) | Lint and format |
| Husky + lint-staged | Pre-commit checks |
| Vitest + React Testing Library | Unit and component tests |
| MSW 2 | Mocks for endpoints not yet delivered, and for tests |
| Playwright + `@axe-core/playwright` | E2E, visual parity, accessibility |
| TanStack Query Devtools | Development builds only |

### 4.4 Versions

**Pinned at M0 (30 Nov 2026), identical to the ClaimInsights baseline** (project owner decision; Spec §2). Exact versions are in `webapp/package.json` and `webapp/package-lock.json`. No move to a newer major version without approval.

| Group | Packages (version) |
|---|---|
| Runtime (installed at M0) | react, react-dom 19.3.1 · react-router 7.18.5 · i18next 27.1.1 · react-i18next 18.0.1 · @fontsource/manrope 5.3.0 · clsx 2.1.1 · tailwind-merge 3.7.0 |
| Build and quality | typescript 5.9.3 · vite 7.3.8 · @vitejs/plugin-react 5.2.0 · tailwindcss, @tailwindcss/vite 4.3.5 · eslint, @eslint/js 9.39.5 · typescript-eslint 8.72.2 · eslint-plugin-jsx-a11y 6.10.2 · eslint-plugin-react-hooks 7.1.1 · prettier 3.10.0 (+ prettier-plugin-tailwindcss 0.8.1) · husky 9.1.7 · lint-staged 17.6.0 |
| Tests | vitest, @vitest/coverage-v8 4.1.12 · jsdom 31.0.0 · @testing-library/react 16.3.3, /dom 10.4.2, /jest-dom 7.0.1, /user-event 14.6.9 · axe-core, @axe-core/playwright 4.14.0 · @playwright/test 1.65.0 (with an npm override that keeps `playwright-core` at 1.65.0, as in ClaimInsights) |
| Added at M3 (Sign in), at the ClaimInsights versions | axios 1.21.1 · zod 4.6.7 · react-hook-form 7.92.0 (+ @hookform/resolvers 5.9.2) · @radix-ui/react-dialog 1.3.1 · lucide-react 1.72.0 · msw 2.15.0 (development dependency; tests only) |
| Added at M4 (Dashboard) | @tanstack/react-query 5.107.1 (the ClaimInsights version) · date-fns 4.4.0 and @date-fns/tz 1.5.0 (DecisionInsights-only; latest releases at least two weeks old) |
| Added at M5a (Claim file) | @radix-ui/react-popover 1.3.1 (the ClaimInsights version): Resolve, confirm and readiness popovers; it positions itself through `element.style`, which the CSP allows (checked in `e2e/claim-file.spec.ts`) |
| Added at M8c (document viewer) | react-pdf 11.1.0 (MIT) with pdfjs-dist 6.5.438 (Apache-2.0), DecisionInsights-only. Both include the fix for **CVE-2024-4367** (pdf.js 4.2.67 and later). The worker (`pdf.worker.min.mjs`) is served from the app, never a CDN, and runs under the existing CSP (`worker-src 'self' blob:`): no CSP errors in `e2e/claim-file.spec.ts`. pdf.js runs with `isEvalSupported: false` and `enableXfa: false`; the annotation layer is off, so PDF links are inactive. Its text-layer stylesheet is a bundled file, which the CSP allows |
| Added in their milestone | Further Radix primitives (ClaimInsights versions) · Zustand (if used), lodash-es (DecisionInsights-only, versions chosen when added) |
| **Not used** | **sonner:** it injects a style tag at runtime, which the CSP blocks (§10.2), as ClaimInsights found. An in-house toast (`components/feedback/Toast.tsx`, ported from ClaimInsights) is used instead. Proposed change to the PRD §8 stack, for the technical lead |

**Differences and notes for the technical lead (Proposed):**
- **Font package:** `@fontsource/manrope` (static 400–800, as ClaimInsights) instead of `@fontsource-variable/manrope` named in `DI-UI-04`. It renders the same weights from local files.
- **Audit:** `npm audit` reports **moderate** advisories in minimatch (GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4), counted as 7 findings along the `typescript-eslint` 8.72.2 chain. The production dependencies have none (`npm audit --omit=dev`: 0, M8c). It is lint tooling only and never ships. The fix is `typescript-eslint` 8.74.0, a minor upgrade; it should be agreed for **both** apps so they stay on one baseline.
- **ESLint 9.39.5** is reported as no longer supported upstream (the same version as ClaimInsights).
- **Bundle size (M3):** the main JavaScript chunk is about 590 kB minified (190 kB compressed), which triggers Vite's 500 kB warning. Sign in loads about 215 kB compressed in total (main chunk, sign-in chunk and styles), within the 250 KB budget for the initial route ([09 §8](09-testing-strategy.md#8-performance-testing)). The budget is re-measured as each page is added and enforced at M11.
- **Bundle size (M4):** the Dashboard loads about 244 kB compressed (main chunk 209 kB, Dashboard chunk 21 kB, styles 11.5 kB), just inside the 250 KB budget. The main chunk is the next thing to split (for example, the API schemas and TanStack Query per route) before M5 adds more.
- **Bundle size (M5a):** the claim file loads about 261 kB compressed (main chunk 207 kB, claim chunk 28 kB, shared chunk 12 kB, styles 14.5 kB), **about 11 kB over** the 250 KB budget; the Dashboard is at 244 kB. Proposed for M11 (when the budget is enforced): keep each API module's zod schemas in its route chunk, load the idle-timeout dialog lazily, or use `zod/mini`.
- **Bundle size (M5b):** the claim file loads about 265 kB compressed (claim chunk 31 kB with the Overview tabs), **about 15 kB over** the budget; the same proposals apply at M11.
- **Bundle size (M6):** the claim file loads about 273 kB compressed (claim chunk 36 kB with Eligibility Recommendation), **about 23 kB over** the budget; the same proposals apply at M11.
- **Bundle size (M7):** the claim file loads about 280 kB compressed (claim chunk 42 kB with the Analysis tab), **about 30 kB over** the budget. The trace drawer is a separate 4 kB chunk loaded on first use. The same proposals apply at M11.
- **Bundle size (M8a):** the claim file loads about 288 kB compressed (claim chunk 47 kB with the right rail), **about 38 kB over** the budget; the same proposals apply at M11.
- **Bundle size (M8b):** the claim file loads about 290 kB compressed (claim chunk 48 kB), **about 40 kB over** the budget. The Claimant History drawer is a separate 8 kB chunk loaded on first use. The same proposals apply at M11.
- **Bundle size (M8c):** the claim file still loads about 290 kB compressed (claim chunk 47 kB); the View wiring adds almost nothing. The viewer is a separate 3.5 kB chunk loaded on the first View. pdf.js loads only when a PDF is first opened: the PDF view chunk is 193 kB compressed and the worker 370 kB, both outside the initial-route budget.
- **Bundle size (M9a):** the claim file loads about 300 kB compressed (claim chunk 53 kB with the Decision section and the reflection workflow), **about 50 kB over** the budget; the same proposals apply at M11.
- **Bundle size (M9b):** the claim file loads about 302 kB compressed (claim chunk 55 kB, about 2 kB more for Call Claimant), **about 52 kB over** the budget; the same proposals apply at M11.
- **Bundle size (M10b):** the claim file loads about 319.5 kB compressed (main chunk 221.7 kB, claim chunk 63.8 kB, shared chunk 12.1 kB, styles 21.9 kB), **about 70 kB over** the budget, under 1 kB more than M10a: the notes, Complete and the read-only switch, partly offset by removing the later-step note. The same proposals apply at M11.
- **Bundle size (M10a):** the claim file loads about 319 kB compressed (main chunk 221 kB, claim chunk 63 kB, shared chunk 12.6 kB, styles 21.9 kB), **about 69 kB over** the budget. Measured the same way (production build, no mocks), `main` at M9b loads 308.6 kB, so M10a adds about 10 kB: 7 kB for the decision components, 2 kB of styles and 1.5 kB of texts and schemas. The M9b entry above says about 302 kB; the 308.6 kB from this side-by-side build is the figure to compare with. The same proposals apply at M11.

The CSP compatibility of each runtime package (for example sonner and react-pdf) is checked when it is added.

## 5. Repository and folder structure

*(Spec §3.1, PRD §8.1. **Decided (`Q27`, project owner, 30 Nov 2026):** the app is built in `webapp/` in this repository (`decisioninsights-development`), next to `docs/` and `poc-reference/` — the same layout as ClaimInsights. A later rename or move to `DecisionInsights-Frontend` remains possible.)*

```
<repo>/
  .github/workflows/      CI (lint, type-check, unit, E2E on merge)
  docs/                   01–11 (this set) + existing-docs/ (original sources, never edited)
  poc-reference/          approved prototype (never edited)
  webapp/                 the SPA (decided location, Q27)
    src/
      app/                root, providers (auth, Query, i18n, router), error boundaries
      navigation/         route table and guards
      api/                axios instance, interceptors, one module per resource, query keys, mappers
      auth/               auth provider (JWT now, OIDC later), idle timeout
      features/
        queue/            Dashboard
        claim-file/
          overview/ eligibility/ analysis/ reflection/ decision/ rail/ history/
        documents/        document grid and viewer
      components/         shared primitives and layout (05 §2–§3)
      hooks/              useNow, useDebouncedValue, useAutosave, useDecisionLock
      i18n/               en/*.json
      styles/             Tailwind entry and @theme tokens
      types/              zod schemas and inferred types (07)
      mocks/              MSW handlers, mock "server" and fixtures (dev / test only)
      config/             the only place that reads import.meta.env (Proposed)
```

**Rules:**
- Features never import from each other.
- Shared components never import from `features/`.
- `api/` is the only code that calls axios.

## 6. Routing and guards

*(PRD §8.2 — Confirmed.)*

| Route | Screen | Access |
|---|---|---|
| `/login` | Sign in | Public |
| `/` | Redirects to `/dashboard` | Authenticated |
| `/dashboard` | Adjudicator Dashboard (DEV) | Role `adjudicator` |
| `/claims/:claimId` | Claim File | Role `adjudicator`; claim assigned to the user; completed claims read-only |
| `/claims/:claimId/view` | Previous week, read-only (`Q15`) | Role `adjudicator` |
| `/forbidden`, `*` | Access denied / not found | — |

- **Unauthenticated visits** redirect to `/login?returnTo=…`. No personal data goes in `returnTo`. Claim IDs are opaque, and claimant names never appear in URLs.
- **Lazy loading:** routes are lazy-loaded.
- **Guards** are for user experience only; the API enforces access.
- **Dashboard view state** (tab, filters, sort and page) is kept in the URL query (`DI-FR-DB-14`). *As built at M4:* **all three search boxes** stay in memory only, not just the claimant name, because the claim ID and general boxes can hold a name too; default values are left out of the URL, and an unknown value falls back to the default.

## 7. State management

### 7.1 Server state and polling

*(PRD §8.3 — Confirmed.)*

| Query key | Endpoint | Refresh |
|---|---|---|
| `['me']` | `GET /me` | On load |
| `['queue','summary']` | `GET /queue/summary` | Every 60 s and on window focus |
| `['queue', params]` | `GET /queue` | Every 60 s and on focus; `placeholderData` keeps the previous page |
| `['claim', id]` | `GET /claims/{id}` | On focus; `If-None-Match` / 304 |
| `['claim', id, 'conversation' \| 'documents' \| 'flags' \| 'notes' \| 'analysis' \| 'decision']` | [06 §4](06-api-contracts.md#4-endpoints) | On demand; invalidated by the related mutations |
| `['claim', id, 'reflection']` | `GET /claims/{id}/reflection` | **Every 30 s while `sent` or a call window is open; at countdown zero** |
| `['claimant', claimantId, 'history', filters]` | `GET /claimants/{id}/history` | When the drawer opens and when filters change |

*As built at M4:* `app/queryClient.ts` (adapted from ClaimInsights) retries a failed read twice, only for retryable errors (network, timeout, 5xx), and never retries mutations. The queue and summary refresh every 60 s and on window focus; the list keeps the previous page on screen while the next loads (`keepPreviousData`). Every query error is typed as `AppError`. The cache is cleared on sign-out.

*As built at M5a:* the claim file reads `['claim', id]`, `['claim', id, 'reflection']` (status, lock and last action only; the 30 s polling comes with the workflow at M9) and `['claim', id, 'flags']`, each refetched on window focus. Resolving a flag is optimistic with rollback; the server's saved copy replaces the optimistic one.

*As built at M5b:* `['claim', id, 'conversation']` loads when the Conversation tab first opens and stays cached; `['claim', id, 'documents']` loads with the page for the tab count.

*As built at M6:* `['claim', id, 'notes']` loads with the page. Saving a note is optimistic: the note shows at the top at once, is taken back with a message if the server refuses, and the list is then refetched. The issues (rows, facts and conclusions) come with `['claim', id]`; each issue's Conversation and Documents tabs filter the cached conversation and document list instead of calling the API again.

*As built at M7:* `['claim', id, 'analysis', area]` loads when an issue's Analysis tab first opens and stays cached; the trace drawer reads the same cached package (no further calls). The drawer is lazy-loaded (`React.lazy`) the first time a trace link is used.

*As built at M8a:* the right rail adds no query. It reads the claim (`timeline`, `evidence`), `['claim', id, 'reflection']` (now with the questions, rounds and how the step ended) and `['claim', id, 'notes']`, which it shares with the issue Notes tabs: a note saved in either place shows in both. The optimistic note is now built inside `useAddNote`.

*As built at M8b:* `['claimant', id, 'history', filters]` loads while the Claimant History drawer is open. The first answer brings the filter lists and the default view is then applied; afterwards the last list stays on screen (`placeholderData`) while the next one loads. The claimant ID is kept in memory, never in a URL.

*As built at M8c:* `['claim', id, 'document', docId]` fetches a document's file while the viewer is open. It is never refetched while open (`staleTime: Infinity`) and is dropped from memory when the viewer closes (`gcTime: 0`). The transcript reuses the conversation query.

*As built at M9a:* `['claim', id, 'reflection']` now carries the full `ReflectionState` and is polled by `useReflection` (`features/claim-file/hooks/useReflection.ts`): every 30 s while `sent` or `deadline_expired`, once 1 s after `deadlineAt` when that comes sooner, and on window focus; never in the other states. The rail, the notice centre and the Decision section read the same query, so they change together. Each action (add, remove, send, proceed-without, responses-viewed) saves on the server and then puts the returned state in the cache; nothing is shown as done before the server answers, except NEW, which clears at once (the server copy follows). The lock is derived from the server's `decisionLocked` and is never stored. The countdown ticks from `useNow` (a 1 s timer) against the server's `deadlineAt`.

*As built at M9b:* `useReflection` also polls every 30 s while a call window is open (`need_review` with `callWindowEndsAt`), and once 1 s after the window ends when that comes sooner; the server then closes the step (`closed`, `closeReason: call_window`). Log attempt and Save Responses (`useLogContactAttempt`, `useSaveCallAnswers`) put the returned state in the cache, like the M9a actions. The call-back date shown with the message left is the server's `callBackBy` (G10); the browser never counts business days. The mock server counts 2 business days from the next 12 AM in the agency time zone (weekends skipped, holidays not, `Q5` working answer) and adds the scenarios `reflection-call-logged`, `reflection-call-limit` and `reflection-call-window-passed`.

**Mutations:**
- Each mutation invalidates its related keys: pin, resolve flag, add note, add / remove question, send, log attempt, save responses, skip, add / accept reasoning, save draft, submit issue, complete.
- **Optimistic with rollback:** pin, flag resolve, notes and reasoning.
- **Retries:** idempotent GETs retry twice with backoff; **mutations never auto-retry** (explicit Retry).
- Saving… / Saved is driven by `useIsMutating()`.

**Local state:**
- A per-claim context (or a small Zustand store) holds the unsaved buffers: the reflection composer (selected questions, call outcome, typed answers) and the decision edit buffers (ticks, overrides, your reasoning, determination text, dirty flag).
- It is cleared on Complete, on leaving the claim and on sign-out.
- UI-only state (collapsed sections, active tabs) is component state; the sidebar preference is in `localStorage`.

### 7.2 Loading, empty and error states

*(PRD §8.4 — Confirmed; visuals TBD — [03 §2.8](03-ui-workflow.md#28-cross-cutting-states).)*

| Area | Skeleton | Empty state |
|---|---|---|
| Dashboard cards and table | 4 cards, 5 table rows | "No claims to show" / Pinned empty text |
| Claim header | Name and two dates | — |
| Claim Insights, readiness, flags | List rows, bar, flag rows | "0" open flags (green) |
| Conversation | Alternating bubbles | — |
| Documents grid / tab | Document rows | "No documents" (Proposed wording) |
| Eligibility issues | 3 issue rows | — |
| Analysis | Chips, tables | "--" values |
| Reflection card | Question rows | Rail empty text |
| Decision issues | Issue rows | — |
| Right-rail widgets | Rows per widget | Notes / Reflection empty texts |
| Claimant History | Result rows | "No weeks match these filters. Reset the filters to see every week." |

Every area also has an **error state with Retry and the request ID**. One failed panel never blocks the page.

### 7.3 Decision lock and countdowns

- `useDecisionLock(claimId)` reads `['claim', id, 'reflection']` and applies the lock table ([02 §4.7](02-prd.md#47-reflection-questions-step)). **The server's `decisionLocked` is final**; the hook never stores anything. After Complete, `readOnly` locks everything.
- Countdowns render from the server timestamps (`deadlineAt`, `callWindowEndsAt`, `sentAt`) using a `useNow(1000)` hook, shown in the agency time zone. At zero the UI refetches; **the server sets the new status**.
- The backend design currently has no lock (`Q20`) and uses other expiry rules (`Q22`). The frontend follows the PRD and mocks it until the backend decides.

### 7.4 Autosave

*(`DI-FR-DC-18`, Should.)*

- Decision choices, reasoning and determination text save as a server draft **800 ms** after the last change.
- Each save sends `PUT …/decision/issues/{area}` with `If-Match: <version>`.
- On `412`: refetch the draft and reapply the local buffer if it is still dirty.
- On failure: keep the buffer and show a retry toast.
- Before sign-out or a token-renewal failure, unsaved buffers are saved where possible.

**As built (M10a, 2 Dec 2026):** `features/claim-file/hooks/useDecision.ts`.

- `useDecisionDraft` reads `['claim', id, 'decision']`. Each issue keeps its unsaved edits in its row component (started from the draft), which stays mounted while the issue is closed. No shared store was needed.
- `useIssueAutosave` waits 800 ms with a plain timer (no lodash), shows Saving… / Saved / Not saved, and saves a waiting edit when the row unmounts. `flush()` saves at once; Submit calls it first.
- All decision writes of one claim run **one after the other** (a small promise queue), so each `If-Match` carries the newest version.
- `412`: the latest draft is fetched and the same edit is sent once more with its version (N13). Submit does the same: on `412` it saves the edit on the latest draft, then submits again.
- `409`: a toast, and the draft and reflection queries are refreshed, so the lock and statuses come from the server (N12).
- After Submit the claim query is refreshed, which updates the Overview's "issues resolved" chip.
- Not built yet: saving buffers before sign-out or a failed token renewal (a waiting edit is saved when the issue unmounts, which covers leaving the page in the app).

**Complete as built (M10b, 2 Dec 2026):** `useCompleteDecision` in the same file.

- `POST …/determination` with `{ note? }` and an `Idempotency-Key` (`crypto.randomUUID()`): one key per confirmed attempt, kept for a retry of that attempt and dropped after success, 409 or 422. It runs in the same per-claim write queue, after any draft save still in flight.
- Success refreshes the claim (which becomes `readOnly`), the decision, the notes and every queue query. The section treats the claim as completed at once, before the refetch.
- `409`: the conflict toast; the claim, decision and reflection are fetched again. `422`: the draft is fetched again and the pending message shown.
- **`readOnly` locks the whole claim** (project owner decision, 2 Dec 2026): `ClaimFilePage` turns off Resolve and every note box, and the Decision section locks with "Decision submitted". The previous-week view uses the same switch and also hides Decision.

## 8. Mock strategy

### 8.1 Rules

1. **Mocks follow the documented contract** ([06](06-api-contracts.md)). Shapes come from Spec §5.2 and PRD §8.5 / §11, and are labelled `PROVISIONAL`. Shapes with no documented source are labelled `PLACEHOLDER` and listed as gaps ([06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer)). **Nothing is invented.**
2. **The mock behaves like the server.** A small in-memory mock "server" owns:
   - the reflection status machine
   - `deadlineAt` and `callWindowEndsAt`
   - the attempt limit and auto-close
   - `decisionLocked`
   - draft versions (`ETag`)
   - submit validation
   - idempotent Complete

   It also simulates a claimant reply. The UI never fakes these.
3. **Fictional, consistent data:** the Paul Nader sample claim, with the prototype's wording but **without its contradictions** ([02 §9.3](02-prd.md#93-sample-data-inconsistencies-in-the-prototype), `Q30`). Until `Q30` is answered, A11 applies: one named scenario, `date-anomaly`, keeps the "documents dated before the injury" case. **All dates are relative to today**, so the default "last 30 days" filter lists the claims (`R9`).
4. **Scenarios** cover the golden path and every negative path ([09 §4](09-testing-strategy.md#4-scenarios)).
5. **No mock code in production** (FedRAMP CM-7): app code never imports `mocks/`, and the production build is checked.

### 8.2 Location and design

**Design (approved with the page-by-page plan, 30 Nov 2026; replaces MSW in the browser):** the browser uses **service-level mocks**, and **MSW is used only in tests**. This is the ClaimInsights approach. It keeps `mockServiceWorker.js` and all mock code out of production builds (FedRAMP CM-7).

- Screens call `api.<resource>.<operation>()` (`webapp/src/api/index.ts`). Each resource has a real implementation (axios, zod, mappers) and a mock implementation with the same interface. At start-up the app installs real or mock services per resource.
- **Unit tests of the real API modules** run them against MSW (`setupServer`), so the HTTP contract, the 401 refresh and the error mapping are tested exactly as they run against the Python API.
- Component and E2E tests use the mock services.

`webapp/src/mocks/`:
- `services/`: the mock implementation per resource (an in-memory mock "server")
- `scenario.ts`, `simulate.ts`: scenarios and simulated latency and errors
- `store.ts` (M10b): the Dashboard rows, created once and shared by the queue and claims mocks, so a claim completed on its page shows as completed on the Dashboard and opens read-only
- `fixtures/provisional/`, `fixtures/placeholder/`: PROVISIONAL and PLACEHOLDER data

`main.tsx` loads `mocks/` with a dynamic import only when a resource is mocked, which is allowed only in development. The production build is checked for the marker `decisioninsights-mock-layer` (`npm run check:no-mocks`); any development-only control added later carries its own marker, listed in that check.

### 8.3 Switching from mocks to the Python API

*(PRD §8.5: "MSW handlers fill in only for endpoints not yet delivered, and for tests; a flag per resource switches mock → real". The variable names below are in use since M3; they stay Proposed until the technical lead confirms them.)*

| Setting | Values | Purpose |
|---|---|---|
| `VITE_API_MODE` | `mock` · `real` | Default for all resources. Default value: `mock` in development, `real` everywhere else; `mock` is refused outside development |
| `VITE_API_MOCK_RESOURCES` | e.g. `analysis,history,reflection` | In `real` mode, the resources still mocked (development only) |
| `VITE_MOCK_SCENARIO` | empty (default) or a named scenario; at M3: `slow`, `offline`, `sign-in-fails`, `sign-in-locked`, `sign-in-rate-limited`. Later pages add theirs, e.g. `deadline-expired`, `call-limit`, `locked-409`, `stale-412` | Scenario for the mock server |
| `VITE_MOCK_LATENCY_MS` | milliseconds, default 400 | Simulated network delay for mocked calls (added at M3) |
| `VITE_MOCK_REFLECTION_REPLY_MS` | milliseconds, 0–3600000; default 60000 | Mock only: the fictional claimant answers this long after Send to Claimant; `0` = never (added at M9a, project owner 2 Dec 2026). The page notices the answer through its regular 30 s check. The E2E build uses 3000 |
| `VITE_FEATURE_PREVIOUS_WEEK_VIEW` | `true` · `false`; empty = on in development, off elsewhere | The read-only previous-week view and its View links (`DI-FR-HI-14`, `Q15`; added at M8b). Not a mock switch: it may be set in any environment |

Switching a resource changes only its module and mapper (`api/<resource>.ts`), never the screens.

## 9. Authentication

*(PRD §8.6 — Confirmed for the POC; OIDC at MVP, `DI-FR-LG-07`.)*

| Step | Behaviour |
|---|---|
| Login | `POST /auth/login` returns a short-lived JWT access token (proposed 15 minutes) and the user with roles |
| Storage | Access token **in memory only**; refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie scoped to the auth path |
| Requests | An axios interceptor adds `Authorization: Bearer <token>` |
| 401 | One silent refresh (`POST /auth/refresh`) and replay; never for `/auth/*` calls; if that fails → `/login?returnTo=…`. *As built: refresh and replay are in the HTTP client (M3). Since M4, any query or mutation that still fails with 401 signs out with the reason "expired" and returns to `/login?returnTo=…`, like an idle sign-out (N4).* |
| Idle | Warning at 15 minutes of inactivity with Stay signed in; sign-out if ignored, 2 minutes later (`Q3`; both times Proposed). An idle sign-out returns to `/login?returnTo=…`, so the adjudicator can come back to the same page |
| Sign out | `POST /auth/logout`; clear the header, query cache and per-claim state; → plain `/login` (no `returnTo`, because the user chose to leave) |
| Restore | On load, the app tries `POST /auth/refresh` (the HttpOnly cookie) and then `GET /me`. **In mock mode a page reload signs out**, because the mock session lives in memory and there is no cookie; the real API restores the session |
| Role | Only users with the `adjudicator` role get in; others see `/forbidden` with Sign Out (`DI-FR-LG-03`). The API shapes are PROVISIONAL ([06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer), G2) |
| MVP | Agency OIDC (Authorization Code + PKCE, MFA, `oidc-client-ts`) replaces the login form behind the same `AuthProvider` interface (Spec §4.1); tokens in memory (`InMemoryWebStorage`); RP-initiated logout to `/signed-out` |

## 10. Security architecture

### 10.1 Frontend controls

*(Spec §6.1, PRD §10.2. FedRAMP control IDs from the NIST SP 800-53 catalog; mapping in [11 §4](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping).)*

| Control area | Frontend measure |
|---|---|
| Session (AC-11, AC-12, SC-23) | Token in memory; idle timeout; full state clear on sign-out |
| Least privilege (AC-6) | Only the SSN last four digits are received; claimant name never in URLs |
| Input and output (SI-10) | AI, claimant and adjudicator text rendered as text; no `dangerouslySetInnerHTML`; request bodies built from schemas (the API rejects unknown fields) |
| Errors (SI-11) | Safe messages and the request ID; no stack traces or internal details |
| Storage (SC-28) | Nothing sensitive in `localStorage` / `sessionStorage`; only the sidebar preference |
| Documents | Fetched with the bearer token as a blob; revoked on close; no signed links reach the browser |
| Least functionality (CM-7) | No mocks, Demo accounts or devtools in production |
| Supply chain (SR-3, SR-11) | No runtime CDN; locked dependencies; SBOM; dependency scanning |

### 10.2 Response headers

*(Spec §6.2 — Confirmed. Set by the static host for the SPA, and by the BFF.)*

| Header | Value |
|---|---|
| Content-Security-Policy | `default-src 'self'; script-src 'self'; worker-src 'self' blob:; connect-src 'self' <API origin> <IdP origin>; img-src 'self' blob: data:; frame-src <IdP origin>; object-src 'none'; frame-ancestors 'none'; base-uri 'self'` |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` |
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(), microphone=(), geolocation=()` |
| Cache-Control | `no-cache` for `index.html`; `immutable` for hashed assets; `no-store` on API responses |
| Access-Control-Allow-Origin (BFF) | The exact adjudicator app origin; bearer tokens only, no wildcard |

### 10.3 Request headers

| Header | When |
|---|---|
| `Authorization: Bearer <token>` | Every API call |
| `X-Request-Id` (UUID) | Every API call (tracing, audit) |
| `If-None-Match` | Polled GETs (claim, reflection) |
| `If-Match` | Decision draft updates |
| `Idempotency-Key` | `POST {claim}/determination` (Complete) |

## 11. Accessibility architecture

- **Patterns:** Radix / shadcn primitives provide the APG patterns (dialog, tabs, disclosure, popover, tooltip, checkbox, radio, select). They are restyled; their semantics are never removed.
- **Live regions:** one polite live region service for the notice centre, Saving… / Saved, the countdown (announced at intervals, not every second), the history results summary and the Submit / Complete outcomes.
- **Focus management:**
  - On route change, focus moves to the `h1`.
  - Drawers and dialogs trap focus and return it to the trigger.
  - Focus is never hidden by the sticky top bar or the rail (`scroll-margin`).
- **Hover equivalents:** every hover detail also opens on focus (shared `Tooltip` / `Popover` behaviour).
- **Checks:** `jsx-a11y` in lint; axe in component and E2E tests ([09 §11](09-testing-strategy.md#11-accessibility-test-requirements)).

## 12. Internationalisation

- All copy, including status labels, lock messages, confirmations and empty states, lives in `i18n/en/*.json`, worded exactly as in Design §8 and the prototype (`DI-UI-06`).
- Keys follow `feature.area.item`.
- English at launch. Dates and numbers are locale-aware.
- `lang="en"` is set on the document.

## 13. Environments and configuration

*(Spec §6.3 — Confirmed unless marked.)*

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | BFF origin |
| `VITE_OIDC_AUTHORITY`, `VITE_OIDC_CLIENT_ID`, `VITE_OIDC_SCOPE` | SSO configuration (MVP) |
| `VITE_AGENCY_TIME_ZONE` | e.g. `America/New_York` |
| `VITE_APP_ENV` | `development` / `uat` / `production` (mocks only in `development`) |
| `VITE_API_MODE`, `VITE_API_MOCK_RESOURCES`, `VITE_MOCK_SCENARIO`, `VITE_MOCK_LATENCY_MS`, `VITE_MOCK_REFLECTION_REPLY_MS` | Mock switching (names Proposed, §8.3) |

- **In the app since M0:** `VITE_APP_ENV`, `VITE_API_BASE_URL` (HTTPS outside development) and `VITE_AGENCY_TIME_ZONE` (default America/New_York). They are validated at start-up by `webapp/src/config/env.ts` and documented in `webapp/.env.example`. The mock switches arrived with Sign in (M3) and are validated by the same file; OIDC at MVP.
- **Environments:** Local (MSW or the dev BFF, with a mock IdP), Development, UAT, Production.
- **Build output:** a static SPA (`dist/`) on any static host or CDN that serves `index.html` for unknown paths and sets the §10.2 headers.

## 14. Differences between the specification and the PRD

The PRD supersedes the specification on these points; the full table is in [02 §9.1](02-prd.md#91-technical-specification-v01-vs-design-document-v13).

| Area | Spec v0.1 | This architecture |
|---|---|---|
| Client state | Redux Toolkit workspace slice (Spec §3.4) | TanStack Query + per-claim context / Zustand; no Redux |
| Sign in | OIDC only; no login form | JWT login form now; OIDC at MVP behind the same interface |
| Reflection timing | 24 h / 24 h, manual "Close & proceed" | 48 h / 2 business days; automatic close by the server |
| Decision | Allow / Deny / Clear buttons + one final "Issue determination" | Accept cards, Submit per issue, Complete (`POST {claim}/determination`) |
| Dashboard page size | 10 | 5 |
| Endpoints | Spec §5 | Spec §5 plus the PRD §8.5 additions (auth, analysis, responses-viewed, submit) — [06](06-api-contracts.md) |

## 15. Compliance and Standards

*(Scope: FedRAMP + W3C only — [01 §12](01-project-overview.md#12-compliance-and-standards-summary). Mapping: [11](11-compliance-requirements-mapping.md).)*

### 15.1 FedRAMP authorization boundary and shared responsibility

| Layer | Responsibility | Status |
|---|---|---|
| Cloud service provider (hosting, network, storage, Firestore / Cloud SQL) | HOST — FedRAMP-authorised service; inherited controls | Needs confirmation (`Q17`, `Q32`) |
| BFF and services | BE — access enforcement, audit, cryptography at rest and in transit, document scanning, retention | Proposed |
| SPA (this repository) | FE — session handling, input / output handling, storage rules, headers compatibility, supply chain of frontend dependencies | Proposed |
| Identity provider (MVP) | OWNER / DoIT — MFA, account management | Needs confirmation (`Q3`) |

### 15.2 Control allocation (proposed; catalog NIST SP 800-53 Rev. 5)

| Control | FE | BE | HOST |
|---|---|---|---|
| AC-2 Account management | — | ✔ | IdP |
| AC-3 / AC-6 Access enforcement, least privilege (assigned claims only; SSN last four) | Supports (guards, minimal data use) | ✔ | — |
| AC-7 Unsuccessful logon attempts | Retry hint for 423 / 429 | ✔ | — |
| AC-11 / AC-12 Session lock and termination | ✔ (idle timeout, sign-out clear) | ✔ (token lifetime) | — |
| AU-2 / AU-3 / AU-12 Audit events and content | `X-Request-Id` | ✔ | ✔ (log storage) |
| IA-2 Identification and authentication (MFA at MVP) | Login / OIDC flow | ✔ | IdP |
| IA-11 Re-authentication | ✔ (one refresh, then sign-in) | ✔ | — |
| SC-7 Boundary protection (headers, CSP) | Compatible code | ✔ (API headers) | ✔ (SPA headers, network) |
| SC-8 / SC-13 Transmission confidentiality, FIPS cryptography | HTTPS only | ✔ | ✔ |
| SC-23 Session authenticity | ✔ (memory token, refresh cookie flags) | ✔ | — |
| SC-28 Protection at rest | ✔ (no sensitive browser storage) | ✔ | ✔ |
| SI-3 Malicious code (document scanning) | — | ✔ | ✔ |
| SI-10 Input validation | ✔ | ✔ (rejects unknown fields) | — |
| SI-11 Error handling | ✔ | ✔ | — |
| SI-12 Information retention | — | ✔ (`Q18`) | ✔ |
| CM-7 Least functionality | ✔ (no mocks / demo in production) | ✔ | ✔ |
| RA-5 / SA-11 / SR-3 Vulnerability scanning, developer testing, supply chain | ✔ (CI scans, SBOM, tests) | ✔ | ✔ |

### 15.3 Secure development and deployment

- **Pull requests:** CODEOWNERS approval; lint, type-check and unit / component tests must pass; E2E on every merge to `main` (Spec §6.4).
- **Supply chain:** dependency and secret scanning in CI, and an SBOM per release (SR-3, RA-5).
- **Builds:** reproducible, from the lockfile; environment variables only through `config/`.

### 15.4 Privacy by design

*(Product rules P5–P6 — [02 §7.3](02-prd.md#73-product-rules-kept-from-the-source-prd-not-compliance-standards); data rules in [07 §9](07-data-models.md#9-data-protection-privacy-and-records-retention).)*

- Only the last four SSN digits ever reach the browser.
- The claimant-name search stays in memory.
- No PII appears in URLs, logs, analytics or browser storage.
- The BFF must not log full query strings or request bodies.
