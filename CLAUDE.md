# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository status

This repo holds the **DecisionInsights adjudicator frontend** (React), its documentation and the approved prototype.

- **The app is in `webapp/`** (`Q27`, decided 30 Nov 2026).
- **The app is built page by page** (`docs/10` §2): Sign in (M3) → Dashboard (M4) → the Claim file section by section (M5–M10). Shared pieces are built inside the first page that needs them (M1 and M2 were withdrawn). After each page: all checks, a side-by-side review with the prototype, a commit on its own branch, and the **project owner's OK before the next page** and before merging into `main`.
- **Status:** M0, M3 Sign in and M4 Dashboard are done (merged and pushed). M5–M9 (M9a Decision frame, Reflection Questions send / skip / responses and the lock; M9b Call Claimant) are merged (M8b's previous-week view is behind a switch, `Q15`; the M8c document viewer's look is proposed, with no design). M10 is split in two: **M10a** (the decision for each issue: Accept cards, reasoning, determination text, Submit per issue, autosave) is merged; **M10b** (Adjudicator Notes, Complete, the whole claim read-only once completed, golden path) is built and awaiting review.
- Project-owner decisions and working assumptions are logged in `docs/01` §10.4 and §9.1. The questions still waiting on NHES, the backend developer and the security team are listed in `docs/01` §10.5.

The repository contains:

- `webapp/`: the React app (see Commands below).
- `poc-reference/`: the approved HTML/CSS/JS prototype. **It is the source of truth and is read-only. Never modify it.**
- `docs/01`–`docs/11`: the project documentation set (Markdown, v0.1 drafts of 30 Nov 2026), written from the original sources. These are the working docs; update them only through the `documentation-maintenance` skill.
- **Original sources. Never edit them:**
  - `docs/DecisionInsight-Frontend-Technical-Specification-v0.1.pdf`
  - everything in `docs/existing-docs/` (the PRD, the Design Document, the Reading Guide, screenshots, wireframes and tools)

The user is not a developer. Explain technical actions in plain language and go step by step.

| Need | Read |
|---|---|
| Scope, sources and precedence, responsibilities, assumptions `A1`–`A12`, risks `R1`–`R10`, open questions `Q1`–`Q35`, decisions log, questions to send, glossary | `docs/01-project-overview.md` |
| Requirements `DI-FR-*`, `DI-UI-*`, `DI-NFR-*`, `DI-CMP-*`; product rules (§7.3); doc and prototype differences (§9) | `docs/02-prd.md` |
| Every screen, button, state and exact message; lock table; prototype-only items; responsive rules | `docs/03-ui-workflow.md` |
| Architecture, routes, state and polling, decision lock, mock strategy, auth, security headers, FedRAMP allocation | `docs/04-technical-architecture.md` |
| Tokens, components, icon map, parity checklist, accessibility contracts | `docs/05-component-inventory.md` |
| Endpoints (all Proposed), InsightPackage mapping, backend-design differences, gaps G1–G13 | `docs/06-api-contracts.md` |
| DTOs, UI models, enumerations, validation, storage, display formats | `docs/07-data-models.md` |
| Coding standards and checklists | `docs/08-coding-standards.md` |
| Test levels, scenarios N1–N24, visual parity, accessibility and security tests | `docs/09-testing-strategy.md` |
| Milestones M0–M13, dependencies, sign-off points | `docs/10-development-roadmap.md` |
| Compliance mapping (`CMP-*`) and evidence log | `docs/11-compliance-requirements-mapping.md` |

## Commands

The app is in `webapp/` (Node 24, see `.nvmrc`). Run commands from `webapp/`. Package versions are pinned to the ClaimInsights baseline (`docs/04` §4.4); don't move to a newer major without approval.

| Task | Command |
|---|---|
| Install | `npm install` (then `npx playwright install chromium` once for E2E; Firefox / WebKit from M11) |
| Dev server | `npm run dev` (needs `VITE_APP_ENV`: copy `.env.example` to `.env.local`, which Git ignores). Runs on the in-browser mocks by default; switches `VITE_API_MODE`, `VITE_API_MOCK_RESOURCES`, `VITE_MOCK_SCENARIO`, `VITE_MOCK_LATENCY_MS`, `VITE_MOCK_REFLECTION_REPLY_MS` and the feature switch `VITE_FEATURE_PREVIOUS_WEEK_VIEW` are explained in `.env.example` (`docs/04` §8.3). In mock mode a page reload signs out |
| Build · preview | `npm run build` · `npm run preview` (preview applies the `docs/04` §10.2 security headers) |
| Type-check · lint · format | `npm run typecheck` · `npm run lint` · `npm run format:check` (`npm run format` to fix) |
| Unit and component tests | `npm test` · single file: `npx vitest run src/path/File.test.tsx` · coverage: `npm run test:coverage` |
| E2E, accessibility, security | `npm run test:e2e` (builds, then serves on port 4173, plus the prototype on 4174) · single spec: `npx playwright test e2e/app-shell.spec.ts` |
| Production bundle check · audit · SBOM | After a production build: `npm run check:no-mocks` · `npm run audit` · `npm run --silent sbom` |

- **Pre-commit hook:** Husky runs ESLint, `tsc -b`, the Vitest suite and a Prettier check when staged files need it (`webapp/.lintstagedrc.js`). Never bypass it.
- **Previewing:** `.claude/launch.json` has `webapp` (dev server, port 5173) and `poc-reference` (the prototype, port 4174).
- **Git:**
  - The remote is `origin` on GitHub.
  - Work on short-lived branches (`feature/…`, `fix/…`, `docs/…`).
  - Commit only when asked; **never push unless the user asks.**
  - CI (`.github/workflows/frontend-ci.yml`) runs on GitHub only after a push.

## Scope

- **In scope:** only the adjudicator (staff) side.
- **Out of scope:** the claimant app (**ClaimInsights**). It already exists in another directory. The claimant pages in the POC (`claims.html`, `new-weekly-claim.html`, `claimant-*.html`) are out of scope.
- **The one link between the two apps:** reflection questions. The adjudicator sends them, and the claimant answers in ClaimInsights.
- **Shared conventions:** the tech spec requires both apps to share tooling, conventions and design tokens. Align with the ClaimInsights project when setting up.

## Which document wins

Docs 01–11 apply these rules already (`docs/01` §7, `docs/02` §9). When going back to the originals, follow PRD §1.3 and the conflict table in PRD §13.4, in this order:

1. **Claim File Design Document v1.3** (`docs/existing-docs/design-approval/DecisionInsights-Claim-File-Design-Document.pdf`) decides look and behaviour.
2. **The approved prototype pages:**
   - `poc-reference/pages/claim-file-process-new.html`
   - `poc-reference/pages/adjudicator-dashboard.html`
   - `poc-reference/pages/ai-analysis-lab.html` (only as the design source for the Analysis tab and trace drawer; it is not a product page)
3. **Frontend Technical Specification v0.1** (`docs/DecisionInsight-Frontend-Technical-Specification-v0.1.pdf`) applies to architecture and security, and only where the design is silent. It predates the design doc and is outdated in places:
   - reflection options and deadlines (it says 24 h; the design says 48 h and a 2-business-day call window)
   - decision controls (it has Allow/Deny buttons; the design has Accept cards, Submit per issue, then Complete)
   - Redux (the design drops it)
   - SSO-only sign-in (the design uses JWT now)
   - dashboard page size (it says 10; the design says 5)
4. **PRD v0.1** (`docs/existing-docs/prd/DecisionInsights-PRD.pdf`) consolidates all of the above. Appendix A is the prototype-to-React parity checklist.

Other references:

- The **Reading Guide** (`Decision_Insight_Reading_Guide.html` / `.pdf`) maps every screen value to its backend source. Items marked "Differs from our design" are places where the backend design doesn't yet match the screens:
  - no adjudication lock
  - one decision per claim, with no "Clear"
  - follow-up questions expire after 7 days
  - adding a question needs a fact code
  - no data source for the quality star ratings
- **Not in scope:**
  - `claim-file-process-history.html`, `js/prototype-history.js` and `css/app-history.css` (an unfinished variant)
  - the "Simulate claimant response" button
  - the Demo accounts panel (not built in any build, owner decision 1 Dec 2026; the demo accounts are typed in during development)

## Reading the docs on this machine

- **The original sources are PDFs** (start with docs 01–11; open the originals only to check a detail). The Markdown sources mentioned in `docs/existing-docs/design-approval/tools/README.md` are not here.
- **The Read tool can't render PDFs** because poppler is not installed. Extract the text instead, writing into the scratchpad:

  ```
  pdftotext -layout <file.pdf> <out.txt>
  ```

  `pdftotext` comes with Git Bash (`/ucrt64/bin`). Its output is Windows-1252, so convert it with `iconv -f WINDOWS-1252 -t UTF-8`.
- **Python is not installed. Node 24 is.**

## Running the POC

- **Serve it over HTTP from `poc-reference/` with any static server.** In the browser pane, `file://` gives a static snapshot and the scripts don't run.
- `index.html` redirects to `pages/login.html`.
- The adjudicator demo account is pre-filled on the login page's "Adjudicator" button. That account leads to `adjudicator-dashboard.html`.
- The pages load Pico CSS, `lucide@latest` and Google Fonts from CDNs, so they need internet access.

## POC architecture (big picture)

- **Static data.** Every page is static HTML with hard-coded sample data. Only one claim is fully built: Paul Nader, week ending 08/08/2026. All 8 dashboard rows open the same claim file.
- **One script runs every page.** `js/prototype-new.js` (about 4.5k lines) is a single `DOMContentLoaded` handler. It wires behaviour through `data-*` attributes and works out which page it is on from the elements present. It also holds sample data as constants:
  - `CLAIM_HISTORY` (Claimant History drawer)
  - `CLAIM_FLAGS` (Attention Required)
  - `READINESS_INPUTS`
  - `followupPool`
- **Code comments record client decisions.** Many are dated, for example `(user, 2026-10-22)`, and explain why the behaviour is the way it is. Read them before changing behaviour.
- **The reflection-questions workflow is a state machine.**
  - `rqBusinessStatus` moves through `need-review → sent → received | deadline-expired | handled | proceeded | closed`.
  - `updateBusinessStatus()` drives the status pill, notices and rail widget.
  - `updateAdjudicationLock()` disables every decision control until the step is resolved.
  - In production the server owns this status and the lock. Countdowns come from server timestamps, and the browser never decides that a deadline has passed.
- **The per-issue decision is built by JS.** The Accept Subtype / Accept Decision cards and the override dropdowns are injected by JS, not written in the HTML. Each issue has its own Submit, and **Complete** finalises all issues after a confirmation.
- **`js/reflection-channel.js` links the two apps through the browser.** It uses the `localStorage` key `ci_reflection_request`. In production this becomes the shared Reflection API.
- **`js/ai-analysis-brief.js`** renders the Analysis tab into `[data-aib]`. It is a port of the Lab design.
- **Styles:**
  - `css/tokens.css` holds the design tokens (colours, type, spacing, radii, shadows). Port these.
  - `css/app-new.css` is about 11.7k lines with heavy `!important` patching, and the claim page has about 70 inline `style=` attributes. Reproduce the rendered look; don't port this CSS verbatim.
- **Known POC defects. Don't replicate these:**
  - the sample data contradicts itself
  - the brand mixes "ClaimInsights" and "DecisionInsights"
  - state is lost on refresh
  - the dashboard's default "filed in the last 30 days" filter hides the August-2026 sample rows, so mock data must use dates relative to today

## Target React app (decided in PRD §8)

- **Stack:**
  - React 19, TypeScript (strict), Vite, React Router 7
  - shadcn/ui (Radix + Tailwind 4), restyled to the prototype tokens; the default shadcn look must never appear
  - lucide-react
  - TanStack Query 5 for all server data
  - react-hook-form + zod
  - axios (one shared client)
  - date-fns + @date-fns/tz (agency time zone America/New_York, MM/DD/YYYY, 12-hour time)
  - i18next
  - sonner
  - react-pdf (document viewer)
  - Manrope bundled locally
  - Vitest, React Testing Library, MSW 2, Playwright + axe
  - **No Redux.** Use per-claim context or a small Zustand store for unsaved state shared across widgets.
- **Folder layout:**
  - `webapp/src/` contains `app/`, `api/`, `features/`, `components/`, `hooks/`, `i18n/`, `styles/`, `types/` and `mocks/`.
  - `features/` contains `queue/`, `claim-file/` and `documents/`.
  - `claim-file/` is split into `overview`, `eligibility`, `analysis`, `reflection`, `decision`, `rail` and `history`.
- **Routes:**
  - `/login`
  - `/dashboard`
  - `/claims/:claimId`
  - `/claims/:claimId/view` (read-only previous week)
  - `/forbidden`
- **Backend:** a separate Python (FastAPI) adjudicator API, built by another developer.
  - One `api/` module per resource.
  - zod schemas plus mappers convert snake_case to camelCase, so backend renames touch one file.
  - Request bodies are built from schemas; the API rejects unknown fields.
  - Mocks fill in only for endpoints that aren't ready yet: **service-level mocks** in the browser (screens call `api.<resource>.<operation>()`; the mock and real modules share one interface), and **MSW only in tests** of the real modules (`docs/04` §8.2). App code never imports `mocks/`; `main.tsx` loads them only in development.
  - Endpoint contract: tech spec §5 and PRD §8.5.
- **Auth:** JWT now.
  - Access token in memory only; refresh token in an HttpOnly cookie.
  - An agency OIDC sign-in (SSO) replaces it at MVP behind the same auth provider interface.
- **Hard rules:**
  - Visual and wording parity with the prototype and screenshots at 1440, 1280 and 1024 px. Desktop only; phones are not a target. WCAG reflow at 320 px is a documented exception (`Q28`).
  - Product name "DecisionInsights" on every screen (`Q2`). Only the confirmed "Skip Questions" ships (`Q29`).
  - Accessibility target is W3C **WCAG 2.2 AA**; every hover-only detail must also work on keyboard focus.
  - Compliance scope is **FedRAMP + W3C only** (project owner decision, 30 Nov 2026). NIST SP 800-53 is used only as FedRAMP's control catalog. The PRD §10 extras (Section 508, ADA, OWASP, NH/NHES laws) need the owner's approval before they apply. Never claim compliance.
  - AI and claimant text is rendered as plain text, never with `dangerouslySetInnerHTML`.
  - No personal data in URLs or browser storage; only the last 4 SSN digits reach the browser.
  - All UI copy lives in i18n files, worded exactly as in the design doc §8 "States and messages".
- **Visual references:** `docs/existing-docs/design-approval/screenshots/` and `wireframes/`.

## Skills

Project skills in `.claude/skills/` mirror the ClaimInsights set. They point to docs 01–11 (sections and IDs); the original sources are used only to check details.

| Skill | Use it when |
|---|---|
| `poc-analysis` | Before building or changing a screen, or to confirm how the prototype behaves (read-only) |
| `ui-preservation` | Building or reviewing look and behaviour; mapping prototype CSS to tokens; WCAG conflicts (report, don't silently change) |
| `react-development` | Implementing an approved feature, route, hook or app setup (not before development is approved; never the backend) |
| `component-development` | Creating or refactoring a reusable, accessible component |
| `api-mock-development` | API modules, zod schemas, mappers, mock services, fixtures and MSW tests; recording backend gaps (never invent endpoints) |
| `testing-and-validation` | Verifying a feature: static checks, unit/component, E2E, visual parity, axe, security (never fake results) |
| `documentation-maintenance` | After an approved decision or answered question: update docs 01–11, CLAUDE.md and the skills together (version bump, change log, stable IDs); never edit the original sources or `poc-reference/` |
