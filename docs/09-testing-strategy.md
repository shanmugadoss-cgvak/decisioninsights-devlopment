# 09 — Testing Strategy

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims (frontend) |
| **Document** | How the frontend is tested: levels, tools, scenarios, accessibility, security, visual parity, traceability, UAT |
| **Version** | 1.7 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (30 Nov 2026): test data per A11 and new edge path N24 (`date-anomaly`); reflow tested as a documented exception (`Q28`, answered) · 0.3 (30 Nov 2026): M0 project setup — actual commands; Chromium only until M11 · 0.4 (1 Dec 2026): M3 Sign in — tests as built (§9.1), mocks in tests (§2), layout parity check (§6) · 0.5 (1 Dec 2026): no Demo accounts panel — sign-in tests type the demo accounts; parity compared with the prototype panel hidden (§6, §9.1) · 0.6 (1 Dec 2026): M4 Dashboard — tests as built (§9.1), Dashboard layout parity (§6); N4 covered · 0.7 (1 Dec 2026): M5a — claim file tests as built (§9.1) and layout parity (§6) · 0.8 (1 Dec 2026): M5b — Overview tab tests (§9.1) and parity (§6) · 0.9 (1 Dec 2026): M6 Eligibility tests (§9.1) and parity (§6) · 1.0 (1 Dec 2026): M7 Analysis tests (§9.1) and parity (§6) · 1.1 (1 Dec 2026): M8a right rail tests (§9.1) and parity (§6) · 1.2 (1 Dec 2026): M8b Claimant History tests (§9.1) and parity (§6) · 1.3 (2 Dec 2026): M8c document viewer tests (§9.1) and review (§6) · 1.4 (2 Dec 2026): M9a tests; Decision parity; N9, N10, N11 (reflection part) and N22 covered · 1.5 (2 Dec 2026): M9b Call Claimant tests (N6–N8) · 1.6 (2 Dec 2026): M10a tests (rules, MSW, mock, component, E2E and parity); N12 and N13 covered · 1.7 (2 Dec 2026): M10b tests: N14, N15, N16 and the golden path |
| **Date** | 1 December 2026 |
| **Status** | Draft for review |
| **Based on** | Frontend Technical Specification v0.1 §6.4; PRD v0.1 §9, §14 |
| **Related documents** | [02 PRD](02-prd.md) · [03 UI Workflow](03-ui-workflow.md) · [08 Coding Standards](08-coding-standards.md) · [10 Development Roadmap](10-development-roadmap.md) · [11 Compliance Mapping](11-compliance-requirements-mapping.md) |

> **In plain words**
>
> Testing proves four things:
> - the app works
> - it looks like the prototype
> - it is usable by everyone
> - it is secure
>
> Most tests run automatically every time code changes. Some, such as screen-reader testing and the final sign-off by NHES, are done by people.
>
> Early on, tests use **mock responses** instead of the real backend. The mock behaves like the server, including the reflection deadlines and the decision lock. Once the backend is ready, the most important journeys are also tested against the real Python API.
>
> **What to review:** that the scenarios in Section 4 cover what NHES expects, and who signs off in Section 10.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

---

## 1. Test levels and tools

*(Spec §6.4 — Confirmed.)*

| Level | Tooling | Coverage |
|---|---|---|
| Unit | Vitest | Decision-lock rules; the sub-issue and recommendation rule (all four combinations); InsightPackage-to-UI formatters (recommendation, confidence "--", readiness colours); date, countdown and business-day display helpers; attention ordering; mappers; error normaliser; the 401 renewal interceptor |
| Component | Vitest + React Testing Library + MSW (+ axe) | Queue search, filters, tabs, sort, pagination, pin and drawer. Attention resolve, "No resolution needed" and cancel. Readiness breakdown. Issue tabs. Every reflection path. Locked and unlocked decision controls. Reasoning accept and add. Determination reset. Autosave and retry. Submit gating and Complete confirmation. Notes. History filters. Document viewer |
| End-to-end | Playwright + `@axe-core/playwright` | Golden path and negative paths (§4); accessibility scans on every screen; visual parity (§6) |
| Static | ESLint, `tsc --noEmit`, Prettier | Every commit (Husky) and in CI |

**Coverage target:** at least 80% of lines in `features/` and `api/` (`DI-NFR-13`).

**Commands** (from `webapp/`, since M0; full list in CLAUDE.md and [08 §11](08-coding-standards.md#11-automated-tooling)):
- all unit and component tests: `npm test`; a single test: `npx vitest run src/path/File.test.tsx`; coverage: `npm run test:coverage`
- E2E: `npm run test:e2e`; a single spec: `npx playwright test e2e/<spec>.spec.ts`

**Browsers:**
- Only **Chromium** is installed and configured (desktop, 1440×900) until M11.
- Firefox and WebKit join the matrix at M11 (§11.4).

**Coverage note:** the 80% threshold is configured in `webapp/vite.config.ts`. It applies since M3, when `features/` and `api/` got their first code (at M3: 95.7% of lines).

## 2. Testing against mocks and the real API

| Stage | API | Purpose |
|---|---|---|
| Development and CI | Service-level mocks in the browser and in component / E2E tests; MSW for the unit tests of the real API modules ([04 §8.2](04-technical-architecture.md#82-location-and-design)) | Every scenario, deterministic clock |
| Integration (per resource, as delivered) | Python BFF, development environment | Contract checks: zod validation of real responses; the golden path |
| UAT | UAT environment, real IdP at MVP | Acceptance (§10) |

The mock server owns the reflection status, deadlines, attempt limit, auto-close, lock, draft versions and idempotent Complete. **Tests never fake these in the UI.** A controllable mock clock moves time forward to test deadline and call-window expiry.

## 3. Test data

- **Fiction only.** All data is made up:
  - the Paul Nader sample claim, adjudicator Sarah Johnson
  - the 8 queue claimants from the prototype
  - IDs, masked SSNs and `example.com` addresses that are obviously fake
- **Never** real claimant PII, real credentials or real tokens.
- **Dates are relative to the test clock / today**, so the default "last 30 days" filed filter lists the claims (`R9`). The design screenshots were taken with the browser date set to 08/28/2026; visual tests freeze the clock to that date for comparison.
- **Consistent values:** the prototype's contradictions ([02 §9.3](02-prd.md#93-sample-data-inconsistencies-in-the-prototype)) are not copied into the main claim. Until `Q30` is answered, A11 applies: the "documents dated before the injury" case is kept as one named scenario, `date-anomaly` (N24), because the Analysis is designed to flag it.
- **Wording:** prototype wording is reused for questions, flags, timeline and conversation.

## 4. Scenarios

### 4.1 Golden path

*(PRD §14.3 — Confirmed.)*

1. Sign in (JWT; mock IdP at MVP).
2. Dashboard: filter and sort.
3. Open a claim.
4. Resolve one flag, and mark another "No resolution needed".
5. Open an issue's Analysis and a Full trace.
6. Send to Claimant, then the claimant replies (backend or MSW).
7. View Responses.
8. Accept one issue as suggested; override another with your reasoning; edit and reset the determination text.
9. Submit each issue.
10. Complete with a note.
11. The claim is read-only, and the Dashboard shows it as Completed.

### 4.2 Negative and edge paths

| # | Scenario | Expected | Requirements |
|---|---|---|---|
| N1 | Wrong password | "email or password is incorrect", announced | LG-04 |
| N2 | Locked out / rate-limited (423 / 429) | Retry hint | LG-04 |
| N3 | User without the adjudicator role | Access-denied screen with Sign Out | LG-03 |
| N4 | Access token expires | One refresh and replay; if that fails → `/login?returnTo=` | LG-02, SH-09 |
| N5 | Idle 15 minutes | Warning; Stay signed in extends; ignoring signs out and clears state | LG-05, LG-06 |
| N6 | Call answered → Save Responses | Status `handled`; unlocked; "Record of Reflection Questions" | RQ-14 |
| N7 | No answer ×2 | Limit message; options lock; the call window auto-closes the request; "Claimant not reached by phone — closed to decision" | RQ-10…12, RQ-15, RQ-17 |
| N8 | No answer, then switch to Send to Claimant | The deadline restarts from the send time | RQ-09 |
| N9 | Skip Questions | Confirmation; `proceeded`; unlocked | RQ-16 |
| N10 | Response deadline passes | Server closes; "Reflection question request closed without response"; unlocked | RQ-17 |
| N11 | Cancel with entries (reflection, Resolve) | Red confirmation; nothing saved on Confirm | RQ-07, OV-09 |
| N12 | 409 on a locked decision | Refetch and explain; controls stay locked | SH-07, SH-09 |
| N13 | 412 stale draft | Refetch the draft, reapply the local buffer | DC-18 |
| N14 | Complete with no / some issues submitted | Amber message; the first pending issue opens; nothing saved | CP-03, CP-04 |
| N15 | Complete twice (double click / retry) | One determination (`Idempotency-Key`); the second is 409 → read-only | CP-06 |
| N16 | Already completed claim | Opens read-only | CP-07 |
| N17 | Offline and reconnect | Banner; writes disabled; text kept; refetch on reconnect | SH-10 |
| N18 | Panel API error | That panel shows Retry and the request ID; the rest of the page works | SH-09 |
| N19 | Pinned tab empty; no matching claims | Exact empty texts | DB-13 |
| N20 | Null confidence | "--", never "0%" | EL-06, AN-01 |
| N21 | `insufficient_basis` recommendation | "No recommendation — insufficient basis"; no Allow / Deny | EL-03 |
| N22 | Remove an added question; try to remove a sent one | The first succeeds after confirmation; the second is impossible (409 / hidden) | RQ-06 |
| N23 | History: no year / no issue type picked; no match | The exact guidance and empty texts | HI-04, HI-06, HI-15 |
| N24 | `date-anomaly` scenario: documents dated outside the claim period (before the injury) | The Analysis trace flags the documents in red with a text label; an attention item is shown | AN-11, OV-06 (A11) |

## 5. Accessibility testing

- **Automated:** axe in every component test and on every E2E screen and state, with the WCAG 2.2 AA tag set.
- **Manual:** the matrix in §11.2, the keyboard-only pass (§11.3) and screen readers (§11.4).
- **Results:** recorded in the evidence log ([11 §6](11-compliance-requirements-mapping.md#6-evidence-log)).

## 6. Visual parity testing

*(`DI-UI-01`, `DI-UI-10`.)*

- Playwright screenshots of each screen and state, compared side by side with:
  - the prototype, served statically from `poc-reference/`, with the clock frozen at 08/28/2026 and the "Test: Simulate claimant response" control hidden
  - the approved screenshots in `docs/existing-docs/design-approval/screenshots/`
- **Widths:** 1440, 1280 and 1024 px (the rail stacked at 1024 px).
- **States:** those listed in Design §5 and D1 §3:
  - overview default
  - readiness breakdown
  - attention resolve form and resolved
  - conversation, documents and conclusion tabs
  - eligibility facts / conversation / analysis / trace / conclusion / notes
  - reflection send / sent / closed / answered / answer popover / view responses
  - call answered / saved / no answer / limit
  - skip confirm / skipped
  - decision issue / AI reasoning popover / add reasoning / override / submitted
  - complete confirm / completed
  - rail timeline / notes
  - history drawer and filters
  - the dashboard default / drawer / filters / pinned / tab and sort
- Differences are **reported**; baselines are never updated to hide them without approval.
- **Sign in (M3):** `e2e/sign-in.spec.ts` opens the prototype `login.html` and the React page at 1440 px and checks that the card, fields and Sign in button are within 4 px of each other. The prototype's Demo accounts panel (not built) is hidden in the test browser's copy of the page, with the trust line's negative bottom margin that made room for it; both screenshots are attached to the report. The brand text differs by decision (`Q2`). 1280 and 1024 px are checked by eye in the page review.
- **Dashboard (M4):** `e2e/dashboard.spec.ts` opens the prototype `adjudicator-dashboard.html` with its clock frozen at 08/28/2026 (so its sample rows show; the prototype is not changed) and the React Dashboard at 1440 px. The sidebar, top bar, nav link, profile, summary card, queue card, title bar, search row, claim ID box, table header, first row and footer must be within 4 px. In the page review they matched exactly at 1440, 1280 and 1024 px, as did the filters panel, the drawer and the collapsed sidebar.
- **Claim file (M5a):** `e2e/claim-file.spec.ts` opens `claim-file-process-new.html` and the React claim file at 1440 px: the top bar and its card, Back, the name, the Overview card and header, the first tab, Collapse, Claim Insights, the readiness bar, Attention Required, the first flag and its Resolve button must be within 4 px. In the page review they matched at 1440, 1280 and 1024 px; the readiness and Resolve popovers and the resolved / no-action-needed rows were compared by screenshot.
- **Overview tabs (M5b):** the same spec opens each tab in both pages and compares the Conversation panel, toolbar, first message, first fact lines, first document card and the Conclusion box within 4 px; in the page review every part matched at 1440, 1280 and 1024 px.
- **Eligibility Recommendation (M6):** the same spec compares the section, the three rows, both pills, the tab bar, the Notes tab, the Facts panel and first row, the Conclusion panel and headline, and the Notes panel and box within 4 px; in the page review every part matched at 1440, 1280 and 1024 px, apart from the Documents panel (each document once, docs/03 §7.3).
- **Analysis (M7):** the same spec compares the summary chips, the Facts card and a row with a note, the Findings card, then the drawer frame, header, Summary, AI Reasoning, Trace path and first step within 4 px. In the page review every part matched at 1440, 1280 and 1024 px for all three issues, and the first card of each drawer page.
- **Right rail (M8a):** the same spec compares the rail, each widget, the first event, the evidence gap row, the first question and the note box within 4 px. In the page review every part matched at 1440, 1280 and 1024 px (two columns under the claim at 1024), including View more, a collapsed widget and a saved note. The question states were checked against the design screenshots.
- **Claimant History (M8b):** the same spec compares the drawer, its header, Search & Filter, Reset filters, the first and last fields, Previous Claims, Sort by, the summary, the first and third weeks, View, the open Week Ending panel and its first option within 4 px. In the page review every part matched at 1440, 1280 and 1024 px, including the Decision "Deny" result.
- **Document viewer (M8c):** there is no prototype screen to compare (the look is proposed). The review used screenshots at 1440, 1280 and 1024 px: a PDF at 100 % and fitted on page 2, the image and the transcript.
- **Decision and Reflection Questions (M9a):** `e2e/claim-file.spec.ts` compares, inside the Decision section, the section, the step card, Send to Claimant and Skip Questions, the first and last issue rows and the notes box; then the Send workspace (card, Add question, footer Send) and the sent view (position and width; its height follows design screenshot `15`, [03 §9.6](03-ui-workflow.md#96-as-built-m9a-2-dec-2026)). Reviewed by measurement at 1280 and 1024 px as well.

## 7. Security testing

*(Detail in §12.)* The functional security tests run in CI. Dependency and secret scans run on every pull request. External tests (penetration testing, DAST) are owned by the security team (`Q34`).

## 8. Performance testing

*(`DI-NFR-01`, `-02`.)*
- Bundle size check: initial route ≤ 250 KB gzipped.
- Lighthouse desktop performance ≥ 90 on Dashboard and Claim File.
- Claim file usable within 2 s at p75 on the agency network (measured in UAT; Proposed).

## 9. Requirement-to-test traceability

Every test names its requirement IDs in the test title, for example `[DI-FR-RQ-09] shows the countdown from deadlineAt`.

| Requirement group | Unit | Component | E2E |
|---|---|---|---|
| `DI-FR-SH-*` shell, notice centre, lock | Lock table | NoticeCentre, ConfirmPopover, drawers | Golden path; N12 |
| `DI-FR-LG-*` sign in | Interceptor | LoginForm | N1–N5 |
| `DI-FR-DB-*` dashboard | Sort / due helpers | Queue components | Golden path; N19 |
| `DI-FR-OV-*` overview | Attention order, readiness colours | Overview components | Golden path; N11 |
| `DI-FR-EL-*` eligibility | Sub-issue rule | Issue rows and tabs | Golden path; N20, N21 |
| `DI-FR-AN-*` analysis | Formatters | Analysis, trace drawer | Golden path |
| `DI-FR-RQ-*` reflection | Status → view mapping | Composers, status line | N6–N11, N22 |
| `DI-FR-DC-*` decision | Submit "missing" rules | Accept cards, reasoning, determination | Golden path; N13 |
| `DI-FR-CP-*` complete | — | CompletePanel | N14–N16 |
| `DI-FR-RL-*` rail | — | Widgets | Golden path |
| `DI-FR-HI-*` history | Filter rules | History drawer | N23 |
| `DI-FR-DV-*` viewer | — | DocumentViewer | Golden path |
| `DI-UI-*` | — | — | Visual parity (§6) |
| `DI-NFR-*` | — | — | §8, §11, §12 |
| `DI-CMP-*` | — | — | §11–§13 |

A full traceability table (requirement → test file) is generated from the test titles at `M11` (Proposed).

### 9.1 Tests as built

**M3 Sign in (1 Dec 2026)** — all in `webapp/`:

| Level | File | Covers |
|---|---|---|
| Unit | `src/config/env.test.ts` | Settings validation; HTTPS outside development; mocks refused outside development (`CMP-FED-CM-7`) |
| Unit | `src/api/errors.test.ts` | Status → error kind; safe messages; no echo of submitted values (`SI-11`) |
| Unit (MSW) | `src/api/auth.test.ts` | Login, restore, sign-out against the PROVISIONAL contract; one refresh and replay on 401; never for `/auth/*` (N4 in part, `IA-11`) |
| Unit | `src/navigation/returnTo.test.ts` | Open-redirect-safe `returnTo` |
| Unit | `src/mocks/services/auth.mock.test.ts` | Mock auth server and scenarios |
| Unit | `src/app/auth/useIdleTimeout.test.tsx` | Idle warning, countdown, timeout (N5) |
| Component (+ axe) | `src/features/auth/pages/LoginPage.test.tsx` | Page, validation, show / hide password, sign-in, `returnTo`, 401 / 423 / 429 (N1, N2), no adjudicator role (N3), no Demo accounts panel, sign-out, route guard, not found, access denied |
| Component (+ axe) | `src/app/auth/IdleTimeout.test.tsx` | Idle dialog: focus on Stay signed in, stay, sign out (N5) |
| E2E (+ axe) | `e2e/sign-in.spec.ts` | Sign in → Dashboard → Sign Out, Back shows nothing; wrong password; access denied; `returnTo`; axe; nothing in browser storage; layout parity (§6) |
| E2E | `e2e/app-shell.spec.ts` | Root → sign in; CSP; no third-party requests; bundled font; storage empty; mock layer in the development build |

**M4 Dashboard (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/utils/format.test.ts` | Agency time zone formats; Today / Tomorrow across midnight in New York; "--" for no score; masked SSN |
| Unit | `src/features/queue/dashboardView.test.ts` | Tab, filters, sort and page in the URL; defaults left out; invalid values ignored; no search text in the URL (`DI-FR-DB-14`) |
| Unit | `src/mocks/services/queue.mock.test.ts` | Mock queue: fixtures, search, filters, tab counts, Due sort, pages, pins, summary, scenarios |
| Unit (MSW) | `src/api/queue.test.ts` | Real queue module: query parameters, mapping, pin PUT / DELETE, contract error on a full SSN |
| Component (+ axe) | `src/features/queue/pages/DashboardPage.test.tsx` | Cards, tabs and counts, skeletons, search after 300 ms, filters and Clear all, tabs by keyboard, sort and `aria-sort`, pages, pin and its rollback, drawer focus and Escape, Claim Adjudication, error panels with Retry and reference, empty states, **expired session signs out with `returnTo` (N4)**, sidebar collapse and Sign Out |
| E2E (+ axe) | `e2e/dashboard.spec.ts` | Search, filter, sort, pin, page, drawer, open a claim; axe (apart from the known grey-text contrast finding, [03 §17.3](03-ui-workflow.md#173-items-recorded-but-not-added)); only the sidebar preference in storage and no names in the URL; layout parity (§6) |

**Not yet covered:** visual parity at 1280 and 1024 px is checked in the page review, not by an automated test; the expired-session path runs in component tests only (the E2E build has no scenario switch).

**M5a Claim file — layout, top bar, notice centre, Overview summary (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit (MSW) | `src/api/claims.test.ts` | Real claims module: escaped claim ID, mapping, reflection, flags, resolve body (note only when resolving, trimmed, ≤ 200), contract error |
| Unit | `src/mocks/services/claims.mock.test.ts` | Every Dashboard claim → the sample with its Dashboard dates; 404; resolve then 409; scenarios |
| Unit | `src/features/claim-file/rules.test.ts` | Notice priority and identity; flag order and counts; status-chip and readiness colours |
| Component (+ axe) | `src/features/claim-file/pages/ClaimFilePage.test.tsx` | Header, dates, Back, Dashboard link current; lock / sent / received notices, focus and ✕; History note; Claim Insights values and star text; readiness breakdown on focus, Esc; Overview tabs, ✕, collapse; flags order, expand, resolve with a note and Ctrl+Enter, no resolution needed, cancel confirm, rollback on failure; error and not found |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Dashboard → claim → resolve → Back; no CSP errors from the popovers; axe (apart from the known prototype colours, [03 §17.3](03-ui-workflow.md#173-items-recorded-but-not-added)); nothing in storage; layout parity (§6) |

**M5b Overview tabs (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/overview/conversationRules.test.ts` | 17 facts from 12 answers (7 / 4 / 6); dimming; highlight ranges (overlaps, out of range, markup kept as text); timestamps; file sizes |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Conversation and documents read and mapped; conclusion; `conversation-error` |
| Component (+ axe) | `src/features/claim-file/pages/ClaimFilePage.test.tsx` | Facts open by default, toggle, Expand / Collapse all, chips and dimming, GAP and "No document uploaded", Retry; documents, sizes, "Transcript", View note, tab count; conclusion |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Each tab opens, filters and closes; axe on each tab (dimmed answers and known prototype colours excepted, docs/03 §17.3); tab layout parity |

**M6 Eligibility Recommendation (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/eligibility/issueRules.test.ts` | Sub-issue rule on the four combinations, insufficient basis, missing answer or sub type, the sample rows; confidence tone 80 / 60 boundaries; per-issue answers (6 / 4, 3 / 3, 5 / 4) keep only their own facts and highlights; per-issue documents once, in order |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Issue fields mapped; notes read and posted with only `tag` and `text`, trimmed; empty and over-500 notes refused; mock notes per claim, newest first; `note-save-fails` |
| Component (+ axe) | `src/features/claim-file/pages/ClaimFilePage.test.tsx` | Rows, pills and descriptions; red "No"; hover details and Esc; Show More / Less; arrow keys, Home / End, focusable panel; tab kept per issue; facts table and "-"; issue conversation counts; documents once; Analysis note; conclusion with and without sub type; notes save, newest first, empty note, per issue, ✕ back to Facts; rollback with message |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Keyboard focus shows the AI details and Esc hides them; open Able, every tab, save a note, ✕; axe after each step (known prototype colours excepted); layout parity of rows, tab bar, facts, conclusion and notes |

**M7 Analysis tab and trace drawer (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/analysis/analysisRules.test.ts` | Summary counts for the three issues and an empty package; trace paths (A3, A4, A5 with "contradicts", A6 without documents); lead fact and fallback; facts a quote supports; facts a document touches, with how |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Path with the area escaped; mapping; contract error; the three packages; highlight ranges point at their phrases; times and document dates; unknown issue 404; `analysis-error` |
| Component (+ axe) | `src/features/claim-file/pages/ClaimFilePage.test.tsx`, `src/features/claim-file/analysis/AnalysisParts.test.tsx` | Chips; both tables, statuses as text, notes, "None"; each link opens its drawer page; focus returns; Finding 1: lead fact, arrow keys, a jump that switches fact, selects, dims, announces and moves focus; the chip again clears; Esc clears then closes; error and Retry; skeleton; "--"; "not on file" |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Keyboard journey: open Full trace with Enter, jump, Esc twice, focus back, a Fact page; axe on the tab and each drawer page (dimmed steps and known prototype colours excepted); no CSP errors; layout parity of the briefing and the drawer |

**M8a Right rail (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/rail/railRules.test.ts` | Widget questions and "How we proceeded" for each reflection scenario; only asked questions after a send; step complete; evidence summary; note tags |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Timeline and evidence mapped; reflection questions, rounds and answers mapped; contract error; the four reflection scenarios |
| Component (+ axe) | `src/features/claim-file/pages/ClaimFilePage.test.tsx`, `src/features/claim-file/rail/RailParts.test.tsx` | Each widget collapses; timeline source on focus and Esc; View more; evidence text labels; questions in each state; Review opens the M9 note; Answered popover contents, focus in, Esc and focus back, ✕; faded skipped questions; notes: Save disabled, Shift+Enter, Enter saves, tags, issue notes in the rail, count, rollback; empty state; skeletons |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Source tip on focus and Esc; collapse and expand; a note saved with Enter; axe on the rail; layout parity of the four widgets (default scenario — the question states are covered by the component tests) |

**M8b Claimant History (1 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/history/historyRules.test.ts`, `src/config/env.test.ts` | Default view; Reset at the default (sort ignored); filter count; weeks follow the years and sub-issues the issue types; Match back to Any; field texts; calendar dates; dimming; the previous-week switch per environment |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Path and query string (no personal data); empty filters left out; contract error; the 24 sample weeks and the design screenshot's first five rows; each filter, Match Any / All, every sort; a previous week opens read-only; unknown claimant; `history-error` |
| Component (+ axe) | `src/features/claim-file/pages/ClaimFilePage.test.tsx`, `src/features/claim-file/history/HistoryParts.test.tsx` | Drawer opens on the default view, ✕ / Esc and focus back; Decision filter, dimming, Reset; MultiSelect keyboard and Esc closing only the list; grouped sub-issues, Match; empty texts and state; Sort by; error and Retry; previous-week banner and nothing that saves; View hidden when the switch is off |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Filter, More, Reset, sort and close with axe on the drawer and an open list; View opens a new tab that signs in and shows the read-only week; layout parity of the drawer |

**M8c Document viewer (2 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/documents/viewerRules.test.ts`, `src/mocks/fixtures/placeholder/documentFiles.test.ts` | Which view each document gets; zoom steps and limits; the sample PDFs are valid (header, page count, cross-reference offsets, escaped text) |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Path with both IDs escaped; the file arrives as a `Blob` with its type; 404 and 403; the sample files; `document-error` |
| Component (+ axe) | `src/features/documents/DocumentViewer.test.tsx` (react-pdf replaced by a stand-in), `src/features/claim-file/pages/ClaimFilePage.test.tsx` | Header facts; page buttons and ← / → with their limits; zoom by button and key within 50–300 %; Fit to width; the image's text alternative and in-memory address deleted on close; the transcript; error and Retry; unknown type; no download, print or link; Esc / ✕ and focus back to View |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | With the real pdf.js on the production build: Page 1 of 2, Next, ←, zoom, Fit to width, no CSP errors with the worker running; the image from a `blob:` address; the transcript; Esc and focus back; axe on each kind |

**M9a Decision frame and Reflection Questions: send, skip, responses and the lock (2 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/reflection/reflectionRules.test.ts`, `src/config/env.test.ts` | Which view each status gets; sent questions and answers; NEW and the responses title; the lock while loading; the countdown text and the spoken countdown; the polling interval (30 s, just after the deadline, none when resolved); `VITE_MOCK_REFLECTION_REPLY_MS` |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | Each reflection call: path, strict body, mapped answer, 409 and 500; the mock state machine (send, the auto-reply on a fake clock, the deadline close, Skip, removing a sent question refused) and the scenarios |
| Component (+ axe) | `src/features/claim-file/decision/DecisionSection.test.tsx`, `src/features/claim-file/pages/ClaimFilePage.test.tsx` | The frame and the lock (reason on keyboard focus); Send: ticks, Add, remove with confirmation, the footer hint, sent → Awaiting response with the countdown; Cancel with and without entries (N11); a failed save changes nothing; the reply unlocks, NEW, View / Hide Responses and viewed saved; the deadline closes (N10); Skip (N9); remove an added question, none for sent ones (N22); Call opens the 9b note; no questions; error and Retry; the rail Review link; no Decision on the previous-week page |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Send two questions → Awaiting response → the mock claimant answers (3 s on the E2E build; the page notices at its 30 s check) → View Responses, NEW gone, Complete available; Skip with its confirmation; layout parity with the prototype |

**M9b Reflection Questions: Call Claimant (2 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/reflection/reflectionRules.test.ts`, `src/mocks/services/claims.mock.test.ts` | Missed calls, the attempt counter and the limit from the server, an open call window, polling while a window is open and just after it ends; the mock call-back deadline in business days (Thursday → Tuesday, Tuesday → Friday, Saturday → Wednesday, a late evening in New York) |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | `contact-attempts` and `handled`: path, strict body (a blank note left out), mapped answer, 409 and 500, the 300 / 2,000 character limits; the mock: calls up to the limit (409 after), the window kept from the first call, the window close when read (N7), answers saved as a phone round on behalf of the claimant (N6), Send after missed calls with the deadline from the send time (N8), the call scenarios and save-fails |
| Component (+ axe) | `src/features/claim-file/decision/DecisionSection.test.tsx` | Call answered: ticking picks it, the response box, the Save hint, then `handled`, unlocked, plain View Responses, the Record with "(via …)" and the rail (N6); No answer: the Log hint, then the status line and the list (N7); the limit (red chip, outcomes locked, message, Cancel only); the window close (N7); switching clears entries and keeps the calls; Send after missed calls (N8); Cancel asks first; a failed save keeps the typed text |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Call answered → Save Responses → Record; No answer twice → the status line → the limit; layout parity with the prototype at 1440 px for the Call view, both outcomes, the response boxes and the limit view (within 4 px). The axe check skips only the attempt chip's colour pair (finding, [03 §17.3](03-ui-workflow.md#173-items-recorded-but-not-added)) |

**M10a Decision for each issue (2 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/decision/decisionRules.test.ts` | The AI values (Deny, "No issue" saved as Clear, no recommendation); what Submit saves and `missing[]` for every tick combination; the joined steps; ticking again drops the override; the "No issue" rule; issues left |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | The five decision calls: escaped paths, `If-Match`, strict bodies (no override sent for a ticked box), the 2,000 / 4,000 limits, mapped answers, 409, 412 and a broken contract; the mock: the first draft, every write refused while locked (N12), versions and 412 (N13), Submit of the AI decision, an override with reasoning and "No issue" (422 when incomplete, 409 once submitted), the claim's decided issue, reasoning added with the name and accepted once, and the four `decision-*` scenarios |
| Component (+ axe) | `src/features/claim-file/decision/IssueDecision.test.tsx`, `DecisionSection.test.tsx` | Accept and Submit (row status, focus back, green notice, "1 issue resolved of 3", read-only submitted issue); override (pencil → focus on the dropdown, Your reasoning required, the summary and the "To record the decision, …" note, unavailable Submit does nothing); ticking again; the "No issue" rule; Add to Reasoning with confirmation and Ctrl+Enter, name and time, never copied, Accept final; Reset with confirmation and the no-op; the popover on keyboard focus and Esc; the amber notice after the last issue; 412 reapplied (N13); a failed save keeps the text with Retry; 409 explained and the issue left as the server has it (N12); the draft error with Retry; while locked the rows open and every control is unavailable |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | Skip → accept Able → the green notice goes after 6 s → override Available with the hint on focus and Saved → Add to Reasoning and Accept on Work Refusal → the amber notice and "3 issues resolved of 3"; layout parity with the prototype for an open issue, Add to Reasoning, an override and a submitted row (within 4 px at 1440 px; also run once at 1280 and 1024 px for the review) |

**M10b Adjudicator Notes, Complete and the golden path (2 Dec 2026):**

| Level | File | Covers |
|---|---|---|
| Unit | `src/features/claim-file/decision/decisionRules.test.ts` | `completeCheck` (none, pending in screen order, ready), the outcomes for the completed message (with the override), open High flags only |
| Unit (MSW) and mock | `src/api/claims.test.ts`, `src/mocks/services/claims.mock.test.ts` | `determination`: escaped path, `Idempotency-Key`, strict body (trimmed note, left out when empty, 2,000 limit), mapped answer, 409 / 422 / 500 and a broken contract; the mock: 409 locked, 422 incomplete, the note tagged Decision, read-only claim, the row completed in the shared store (Completed tab, Completed today), the same key replayed and another refused (N15), no writes after; a completed Dashboard row: skipped questions, every issue submitted, 409 on writes and resolves |
| Component (+ axe) | `src/features/claim-file/decision/Complete.test.tsx`, `DecisionSection.test.tsx` | N14 (none, two pending, one pending: the messages, the first pending issue opens with focus, no confirmation); the counter; Cancel saves nothing; the High-flag description; double Confirm → one note, the completed message, Completed with "Decision submitted", "• Saved", the claim read-only (no new note box, no Resolve), rows not faded and still readable (N15); `complete-fails` keeps the note; a 409 explains the conflict; a completed Dashboard row opens read-only (N16) |
| E2E (+ axe) | `e2e/claim-file.spec.ts` | **The golden path:** sign in → Dashboard → claim → Complete too early (N14) → Skip → three submits → note → Complete with the High-flag warning → the completed message, Completed, the note in Notes, read-only → Dashboard (Completed today up, the Completed tab) → the claim opens read-only (N16); a sample completed row opens read-only with "Decision submitted"; layout parity with the prototype for the notes panel, Complete, the confirmation's place and the completed footer at 1440 px (also run at 1280 and 1024 px for the review), within 4 px |

N14, N15 and N16 pass on the mocks; the golden path passes on the mocks.

The full E2E run once failed the M8c PDF test (a timeout while the suite ran in parallel); it passed on its own and in a second full run. Not changed by M10a.

The Analysis tab block in `ClaimFilePage.test.tsx` now has a 15 s limit: its four drawer journeys with axe came close to the 5 s default under coverage.

## 10. User acceptance testing (UAT) and sign-off

*(PRD §14.10.)*

- **Who:** the NHES product owner and the adjudication lead.
- **Environment:** UAT, against the real Python API.
- **Scripts:** the golden path and the reflection paths.
- **Sign-off points:** listed in [10 §7](10-development-roadmap.md#7-approval-and-sign-off-points).

## 11. Accessibility test requirements

### 11.1 Automated checks

- axe (WCAG 2.2 AA tags) in component and E2E tests: zero violations (`DI-CMP-01`).
- `jsx-a11y` lint rules.
- W3C HTML validation of built pages (`CMP-W3C-01`).

### 11.2 WCAG 2.2 AA manual test matrix

| Area | Checks | Mapping |
|---|---|---|
| Structure | Landmarks, one `h1`, heading order, page titles | `CMP-A11Y-01` |
| Keyboard | All controls reachable and operable; logical order; no traps; Enter / Space on table rows | `CMP-A11Y-02` |
| Focus | Visible; not obscured by the sticky top bar, rail or drawers; returns after dialogs | `CMP-A11Y-03`, `-20` |
| Names and status | Icon buttons named; states exposed; live regions announce once and politely | `CMP-A11Y-04` |
| Forms | Labels, hints, errors, `autocomplete`, paste | `CMP-A11Y-05`…`-07` |
| Contrast and colour | Every token pair; locked rows; colour never alone | `CMP-A11Y-08`, `-14` |
| Reflow and resize | 200% text without loss; reflow at 320 CSS px is a documented exception (`Q28`, answered) — record the result for the accessibility lead | `CMP-A11Y-09` |
| Targets | ≥ 24×24 CSS px | `CMP-A11Y-11` |
| Hover / focus content | Every hover detail on focus; dismissible; hoverable | `CMP-A11Y-13` |
| Motion and timing | Reduced motion; idle warning extension | `CMP-A11Y-15`, `-16` |
| Non-text content | Meters, stars, highlights, icons | `CMP-A11Y-17` |
| Tables | Headers, `aria-sort` | `CMP-A11Y-18` |

### 11.3 User-scenario testing (W3C WAI)

Run the golden path and the reflection paths keyboard-only, with a screen reader, and at 200% zoom.

### 11.4 Assistive technology and browser matrix

| Assistive technology | Browser |
|---|---|
| NVDA | Firefox, Chrome |
| JAWS | Chrome, Edge |
| VoiceOver (macOS) | Safari |
| Windows Magnifier / high-contrast mode | Edge |

The browser support follows `DI-NFR-04` (the last two versions of Chrome, Edge, Firefox and Safari).

### 11.5 Accessibility evidence (W3C WCAG 2.2 AA)

The axe reports, the manual matrix, the screen-reader notes and the evaluation report (WCAG-EM, `Q33`) are stored per [11 §6](11-compliance-requirements-mapping.md#6-evidence-log).

## 12. Security test requirements

### 12.1 Automated security testing

- Dependency scanning (`npm audit` or equivalent) and secret scanning on every pull request (RA-5).
- SBOM per release (SR-3).
- Production build check: no `mocks/`, Demo accounts, devtools or test controls (CM-7).

### 12.2 Functional security tests

| Test | Control |
|---|---|
| XSS payloads in conversation text, notes, reasoning, call responses, question text and file names render as text | SI-10 |
| Request bodies contain only schema fields | SI-10 |
| No token, PII or claim data in `localStorage`, `sessionStorage`, URLs (including `returnTo`) or console logs | SC-28, AC-6 |
| Only `ssnLast4` appears in responses and on screen; the claimant-name search is not in the URL | AC-6 |
| Sign-out and idle timeout clear the token, cache and buffers; Back shows no claim data | AC-11, AC-12 |
| 401 → one refresh → sign-in | IA-11 |
| `X-Request-Id` on every request | AU-3 |
| Safe error messages with the request ID | SI-11 |
| Document blob URLs revoked on close | SC-28 |
| CSP and security headers present per environment (Spec §6.2) | SC-7 |

### 12.3 Manual and external security testing

- **Backend authorization tests** (IDOR on claim IDs, role checks) are BE tests (AC-3).
- **Penetration testing and DAST** on deployed environments: OWNER / HOST (`CMP-FED-HOST-04`, `Q34`).

## 13. Compliance evidence

- The evidence produced by §5–§12 is recorded in [11 §6](11-compliance-requirements-mapping.md#6-evidence-log), with the mapping ID, the location and the reviewer.
- Which results are release gates, and who signs them: `Q34`.
- **Passing tests are evidence, not a compliance claim.**
