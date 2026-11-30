# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository status

This repo is the starting point for the **DecisionInsights adjudicator frontend** (React). The React app has **not been scaffolded yet**, so there are no build, lint or test commands. When it is created, add its commands here, including how to run a single test.

Right now the repo holds only reference material:

- `poc-reference/`: the approved HTML/CSS/JS prototype. **It is the source of truth and is read-only. Never modify it.**
- `docs/`: specifications, the PRD, design documents, screenshots and wireframes.

The user is not a developer. Explain technical actions in plain language and go step by step.

## Scope

- **In scope:** only the adjudicator (staff) side.
- **Out of scope:** the claimant app (**ClaimInsights**). It already exists in another directory. The claimant pages in the POC (`claims.html`, `new-weekly-claim.html`, `claimant-*.html`) are out of scope.
- **The one link between the two apps:** reflection questions. The adjudicator sends them, and the claimant answers in ClaimInsights.
- **Shared conventions:** the tech spec requires both apps to share tooling, conventions and design tokens. Align with the ClaimInsights project when setting up.

## Which document wins

Follow PRD §1.3 and the conflict table in PRD §13.4, in this order:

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
  - the Demo accounts panel (dev builds only)

## Reading the docs on this machine

- **Only the PDFs are in the repo.** The Markdown sources mentioned in `docs/existing-docs/design-approval/tools/README.md` are not here.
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
  - MSW fills in only for endpoints that aren't ready yet.
  - Endpoint contract: tech spec §5 and PRD §8.5.
- **Auth:** JWT now.
  - Access token in memory only; refresh token in an HttpOnly cookie.
  - An agency OIDC sign-in (SSO) replaces it at MVP behind the same auth provider interface.
- **Hard rules:**
  - Visual and wording parity with the prototype and screenshots at 1440, 1280 and 1024 px (desktop only; phones are not a target).
  - WCAG 2.1 AA; every hover-only detail must also work on keyboard focus.
  - AI and claimant text is rendered as plain text, never with `dangerouslySetInnerHTML`.
  - No personal data in URLs or browser storage; only the last 4 SSN digits reach the browser.
  - All UI copy lives in i18n files, worded exactly as in the design doc §8 "States and messages".
- **Visual references:** `docs/existing-docs/design-approval/screenshots/` and `wireframes/`.
