# 03 — UI Workflow

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | Page-by-page workflow, every button and interaction, states, messages, validations and responsive behaviour |
| **Version** | 1.6 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (30 Nov 2026): owner answers recorded — brand "DecisionInsights" (`Q2`), only the confirmed Skip ships (`Q29`), desktop-only with a documented reflow exception (`Q28`); Claim Adjudication target per A10 · 0.3 (1 Dec 2026): Sign in as built at M3 (§3.4) — new texts flagged for wording approval; Demo accounts small text recorded (§17.3) · 0.4 (1 Dec 2026): Demo accounts panel removed (project owner, M3 review) — §3, §3.4, §15, §17.3 · 0.5 (1 Dec 2026): Dashboard as built at M4 (§4.5): differences from the prototype, new texts for wording approval, findings; §17.3 rows · 0.6 (1 Dec 2026): M4 approved and merged (§4.5); Claim file 5a as built (§6.7) — differences, new texts, contrast findings (§17.3) · 0.7 (1 Dec 2026): M5a approved; Overview tabs as built (§6.8); §6.4 prototype note corrected; contrast findings for the green chip and dimmed answers (§17.3) · 0.8 (1 Dec 2026): M6 Eligibility Recommendation as built (§7.3): differences from the prototype, new texts, Verify item; §17.3 Able Deny vs conclusion · 0.9 (1 Dec 2026): M7 Analysis tab and trace drawer as built (§8.3): differences, new texts, sample-data notes; §17.3 dimmed trace steps · 1.0 (1 Dec 2026): M8a right rail as built (§12.1): differences, new texts, sample-data notes; §17.3 faded skipped questions · 1.1 (1 Dec 2026): M8b Claimant History as built (§13.1): differences, new texts, sample-data notes; §17.3 dimmed history issues · 1.2 (2 Dec 2026): M8c document viewer as built (§14.3, look proposed, to approve) · 1.3 (2 Dec 2026): M8c approved; M9a Decision frame and Reflection Questions as built (§9.6): differences, new texts; §17.3 locked fade · 1.4 (2 Dec 2026): M9a approved; M9b Call Claimant as built (§9.7): differences, new texts; §17.3 attempt chip contrast · 1.5 (2 Dec 2026): M10 split into 10a / 10b (project owner); §10.4 as built (M10a): rows, Accept cards, reasoning, determination text, Submit, autosave, differences and new texts · 1.6 (2 Dec 2026): §11.1 as built (M10b): Adjudicator Notes, Complete, the read-only claim; M10a approved and merged |
| **Date** | 1 December 2026 |
| **Status** | Draft for review |
| **Based on** | Claim File Design Document v1.3 (§4 wireframes, §7 Elements and behavior, §8 States and messages, D1), approved prototype (`poc-reference/`), PRD v0.1 §6 |
| **Related documents** | [02 PRD](02-prd.md) (requirement IDs) · [05 Component Inventory](05-component-inventory.md) · [06 API Contracts](06-api-contracts.md) |

> **In plain words**
>
> This document walks through every screen in the order an adjudicator uses them. It lists **every button and what happens when you press it**, what the screen shows while loading or locked, and the exact messages.
>
> Wording in "quotes" is the exact text from the design document or the prototype. Items marked **Prototype only** are demo features that will be replaced.
>
> **What to review:** that each screen behaves the way you expect, and that nothing from the prototype is missing.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)). Rows are **Confirmed** (Design v1.3 / prototype) unless marked otherwise.

**Screenshots and wireframes** are in `docs/existing-docs/design-approval/screenshots/` and `.../wireframes/` (for example `01-overview-default.png`, `14-rq-workspace-send.png`, `D1-dashboard-default.png`).

**Sample data** in examples (Paul Nader, week ending 08/08/2026, Sarah Johnson) is fictional ([01 A5](01-project-overview.md#91-assumptions)).

---

## 1. Journey map

*(Design §2, PRD §5. Wireframe `00-adjudicator-journey.svg`.)*

```
Sign in ─▶ Dashboard (DEV) ─▶ Claim file
                               1 Review the claim      Overview: Claim Insights, conversation, documents, timeline; resolve Attention Required
                               2 Check eligibility     Per issue: Facts, Conversation, Documents, Analysis (Full trace), Conclusion, Notes
                               3 Reflection questions  Send to Claimant · Call Claimant · Skip Questions   ← adjudication LOCKED until done
                               4 Decide each issue     Accept or change AI sub type and decision; reasoning; determination text; Submit <issue>
                               5 Complete              Optional Adjudicator Notes · Complete · Confirm      ← claim becomes read-only
                               any  History            Claimant History drawer; View a previous week read-only (new tab)
```

| Route | Screen | Section |
|---|---|---|
| `/login` | Sign in | [§3](#3-sign-in--login) |
| `/dashboard` | Adjudicator Dashboard (DEV) | [§4](#4-adjudicator-dashboard-dev--dashboard) |
| `/claims/:claimId` | Claim file | [§5](#5-claim-file--page-layout--claimsclaimid)–[§14](#14-document-viewer-and-previous-claim-view) |
| `/claims/:claimId/view` | Previous week, read-only (`Q15`) | [§14.2](#142-previous-claim-read-only-view) |
| `/forbidden`, `*` | Access denied / not found | [§2.8](#28-cross-cutting-states) |

## 2. Shared UI

### 2.1 Layout shell

- Sidebar on the left; workspace on the right with a top bar.
- On the claim file the workspace has a **main column** (Overview, Eligibility Recommendation, Decision) and a **right rail** (Relevant Timeline, Document List / Evidence Gap, Reflection Questions, Notes).
- Below 1280 px the rail stacks under the main column ([§16](#16-responsive-behaviour)).

### 2.2 Sidebar (`DI-FR-SH-01`)

| Element | Behaviour |
|---|---|
| Brand | "DecisionInsights" with the DI mark on every screen (`Q2`, answered). The prototype's "ClaimInsights" / CI on the login and Dashboard is **Prototype only** |
| Collapse toggle (`panel-left-close`) | Collapses the sidebar to icons. The state is remembered per browser (prototype key `adjudicatorSidebarCollapsed` in `localStorage`; non-sensitive). `aria-expanded` reflects the state |
| Dashboard link (`layout-dashboard`) | Goes to `/dashboard`; `aria-current="page"` when active |
| Profile | Initials avatar "SJ", name "Sarah Johnson", role "Adjudicator" — from `GET /me` |
| Sign Out (`log-out`) | Clears the session ([§3.2](#32-buttons-and-interactions)) and returns to `/login` |

### 2.3 Top bar and claim header (`DI-FR-SH-02`, `-03`)

| Element | Behaviour |
|---|---|
| Back arrow (`arrow-left`) | Link to the Dashboard; accessible name "Back to dashboard" |
| Claimant name | e.g. "Paul Nader" (`h1`) |
| Week Ending / Filed On | e.g. "08/08/2026" / "08/09/2026" (MM/DD/YYYY) |
| History (`calendar-clock`, `arrow-up-right`) | Opens the Claimant History drawer ([§13](#13-claimant-history-drawer)); highlighted while open; `aria-haspopup="dialog"`, `aria-expanded`. Tooltip: "Claimant history: previous claims, prior adjudications and related records" |
| Notice centre | [§2.4](#24-notice-centre-di-fr-sh-04) |
| Status pill (prototype) | The prototype shows a reflection status pill (Open · Awaiting Response · Deadline Expired · Response Received · Answered on Call · Proceed Without Questions · Closed — No Response). **Design v1.3 replaces the three notices and pill with one notice-centre message** (PRD §13.4); the pill is not carried forward unless the design is changed |
| "Test: Simulate claimant response" (`message-circle-reply`) | **Prototype only.** Removed |

### 2.4 Notice centre (`DI-FR-SH-04`)

- Right of the top bar. Shows **one message at a time**, in priority order:
  1. a Submit or Complete message
  2. the adjudication lock reason
  3. the last reflection-question action, with its date and time
- Full text on hover and focus. A message can be closed with ✕.
- Announced through a polite live region. Green or amber colour is always paired with text.
- Messages: lock texts in [§2.5](#25-adjudication-lock-di-fr-sh-07); Submit and Complete texts in [§10.3](#103-submit-and-notices) and [§11](#11-complete).

### 2.5 Adjudication lock (`DI-FR-SH-07`)

*(Design §8, PRD §6.7. The lock is computed from server state and never stored in the browser — [04 §7](04-technical-architecture.md#7-state-management).)*

| Reflection question state | API status | Adjudication | Notice centre message |
|---|---|---|---|
| Not yet reviewed | `need_review` | Locked | "Adjudication process locked — review reflection questions to proceed." |
| Sent to claimant, awaiting response | `sent` | Locked | "Adjudication process locked — Response Not Received. Awaiting claimant response or deadline." |
| Response received | `received` | Unlocked | "Reflection question response received · date time" |
| Answered on a call (responses saved) | `handled` | Unlocked | "Reflection questions answered on a call with the claimant · date time" |
| Skipped | `proceeded` | Unlocked | "Proceeded without reflection questions · date time" |
| Response deadline passed (closed automatically) | `closed` | Unlocked | "Reflection question request closed without response · date time" |
| Call window passed after unanswered calls (closed automatically) | `closed` | Unlocked | "Claimant not reached by phone — closed to decision · date time" |

**While locked:**
- These controls are disabled with the tooltip "Adjudication process locked":
  - issue decisions
  - reasoning
  - determination text
  - the Adjudicator Notes
  - Submit and Complete
- The issue rows are faded.
- **Everything can still be opened and read.** After Complete, the same controls show "Decision submitted" (prototype) and the claim is read-only.

### 2.6 Confirmation popovers

*(`DI-FR-SH-05`, Design §8.)*

- Each popover opens at the button that asked. It shows:
  - an eyebrow, "PLEASE CONFIRM" (or "THIS CAN'T BE UNDONE" in red)
  - one question
  - Cancel / Confirm
- Esc, Cancel or a click outside cancels.

| Action | Message | Tone |
|---|---|---|
| Skip Questions | "Are you sure you want to proceed to adjudication without considering the reflection questions?" | Primary |
| Remove question | "Are you sure you want to remove this question?" | Red |
| Cancel with entries (reflection workspace, Resolve popover) | "Are you sure you want to cancel? Everything you entered will be cleared." | Red |
| Save reasoning | "Are you sure you want to save this reasoning?" | Primary |
| Reset determination text | "Are you sure you want to reset the determination text?" | Red |
| Complete | "Are you sure you want to complete this decision?" | Primary |

Send to Claimant, Save Responses, Log attempt and each issue's Submit **don't** ask for confirmation.

### 2.7 Drawers and dialogs (`DI-FR-SH-06`)

| Drawer / dialog | Opened from | Notes |
|---|---|---|
| Claim drawer | A Dashboard row | [§4.3](#43-claim-drawer) |
| Trace drawer | Analysis tab: Fact ID, evidence chip, policy link, Full trace | [§8.2](#82-trace-drawer) |
| Claimant History drawer | History button | [§13](#13-claimant-history-drawer) |
| Document viewer (modal) | Any View button | [§14.1](#141-document-viewer-new) |
| Full Recommendation Summary (modal) | Prototype `data-full-summary-modal` | **Verify:** the prototype has the modal, but no visible trigger was found; not in Design v1.3 |
| "Send to Claimant — Awaiting Response" / "Response to Reflection Questions" (modals) | Prototype | The Spec §4.3.4 mentions them; **Design v1.3 replaces them** with View Responses and the responses card ([§9.5](#95-after-the-step-and-view-responses)) |

Drawers slide in from the right. They trap focus, close with ✕, Esc or a click outside, and return focus to the trigger. The page behind does not scroll.

### 2.8 Cross-cutting states

*(PRD §8.4, `DI-FR-SH-08`…`-10` — required; the prototype has no designs for these.)*

| State | Behaviour |
|---|---|
| Loading | Skeletons shaped like the final content, for every data area ([04 §7.2](04-technical-architecture.md#72-loading-empty-and-error-states)) |
| Panel error | An error state with Retry and the request ID; one failed panel never blocks the page |
| 401 | One silent refresh and replay; if that fails → `/login?returnTo=…` |
| 403 / 404 | The access-denied / not-found screen (`/forbidden`, `*`) |
| 409 | Refetch and explain (decision locked, request already closed, already completed) |
| 412 | Draft version mismatch: refetch the draft and reapply the local edit |
| 5xx / 429 | Toast with Retry |
| Offline (`DI-FR-SH-10`, S) | Offline banner; write controls disabled; unsaved text kept; refetch on reconnect |
| Idle 15 min (`DI-FR-LG-05`) | A warning dialog with Stay signed in; signs out if ignored |

**Visual design `TBD`** for skeletons, error states, the offline banner, the idle dialog and the access-denied screen. They follow the prototype tokens and need design approval.

## 3. Sign in — `/login`

*(Prototype `pages/login.html`; `DI-FR-LG-*`.)*

### 3.1 Elements

| Element | Content |
|---|---|
| Card | Logo, "Sign in to continue to your workspace" |
| Email address | `mail` icon; type email; `autocomplete="username"` in React (the prototype uses `email`) |
| Password | `lock-keyhole` icon; Show / Hide button (`eye` / `eye-off`) |
| Sign in button | "Sign in" with `arrow-right` |
| Trust line | `shield-check` "Secure prototype access" — **Verify** (prototype wording; production wording `TBD`) |
| Demo accounts panel | Claimant and Adjudicator buttons — **Prototype only**; not built in any build (`DI-FR-LG-08` withdrawn, project owner, 1 Dec 2026) |

### 3.2 Buttons and interactions

| Control | Trigger | Result |
|---|---|---|
| Show password | Click | Toggles the password type; label "Show password" / "Hide password"; icon `eye` / `eye-off` |
| Demo account (dev only) | Click | Fills email and password; marks the button selected |
| Sign in | Submit | `POST /auth/login` → on success go to `returnTo` or `/dashboard`. Errors: 401 → "email or password is incorrect"; 423 / 429 → retry hint; network → toast. A non-adjudicator role → access-denied screen with Sign Out (`DI-FR-LG-03`) |
| Sign Out (any screen) | Click | Clears the token, query cache and per-claim state; `POST /auth/logout`; → `/login` (`DI-FR-LG-06`) |

Prototype behaviour: the adjudicator credentials go to `adjudicator-dashboard.html`; any other credentials go to the claimant `claims.html` (**Prototype only**).

### 3.3 States

Idle · Submitting (button busy) · Error (inline, announced) · Locked out (423) · Rate-limited (429) · Network error.

### 3.4 As built (M3, 1 Dec 2026)

*(Awaiting the project owner's review. Texts marked **New** have no source in the design or prototype; their wording is Proposed and needs approval.)*

- **Card and layout:** the prototype card, background, accent bar and spacing, checked against `login.html` at 1440 px (card, fields and button within 4 px, compared with the prototype page with its Demo accounts panel hidden).
- **Brand:** the **DI** mark with "Decision" + "Insights" (`Q2`). It is the page's only `h1`. Page title "Sign in · DecisionInsights" (written with a vertical bar in the app).
- **Fields** start empty, except when a Demo account fills them.
- **Validation (New):** "Enter your email address." · "Enter a valid email address." · "Enter your password." Shown under the field, linked with `aria-describedby`, field marked `aria-invalid`.
- **Sign-in errors:** 401 → "Your email or password is incorrect." (wording New, meaning from §3.2). 423 and 429 → "Too many attempts. Please wait a moment and try again." (New). Network → "We couldn't connect. Check your internet connection and try again." (New), shown **inline in the same announced error area instead of a toast** — toasts arrive with a later page (Proposed). All are `role="alert"`.
- **No Demo accounts panel** (project owner, 1 Dec 2026; `DI-FR-LG-08` withdrawn). In development the prototype's two demo accounts are typed in; the Claimant one has no adjudicator role, so it shows access denied (`DI-FR-LG-03`). The card ends with the trust line.
- **Access denied `/forbidden` (New, design TBD §2.8):** "Access denied" · "This workspace is for adjudicators. Your account doesn't have access to it." · Sign out (signed in) or "Back to sign in" (signed out).
- **Not found `*` (New, design TBD):** "Page not found" · "We couldn't find this page." · "Go to the Dashboard".
- **Idle dialog (New, design TBD):** "Are you still there?" · "For your security, you will be signed out in {time} because there has been no activity." · **Stay signed in** (focused) · Sign out. An alert dialog that Escape does not close; the countdown is announced every 30 seconds and in the last 10.
- **Sign Out:** lands on plain `/login`. An idle sign-out lands on `/login?returnTo=…` so the user can come back ([04 §9](04-technical-architecture.md#9-authentication)).
- **Temporary Dashboard page (until M4):** "Adjudicator Workspace", "Signed in as {name} · Adjudicator" and Sign Out. It is not part of the design and is replaced by the Dashboard.

## 4. Adjudicator Dashboard (DEV) — `/dashboard`

*(Design D1; prototype `pages/adjudicator-dashboard.html`; `DI-FR-DB-*`. **DEV page**, `Q1`.)*

### 4.1 Elements

| # | Element | Content (sample) |
|---|---|---|
| 1 | Header | "Adjudicator Workspace", "Sarah Johnson · Adjudicator", "8 claims awaiting review" (`inbox`) |
| 2 | Summary cards | My queue "8" "claims assigned" (`inbox`) · Due today "3" "1 high priority" (`calendar-clock`) · In progress "3" "Avg. age 1.8 days" (`timer`) · Completed today "6" "Last at 11:35 AM" (`badge-check`) |
| 3 | Search | "Search claim ID" (`search`), "Search claimant" (`user-search`), "Priority, status, issue, employer…" (`scan-search`), each with ✕ |
| 4 | Filters / Search / Clear all | "Filters" (`sliders-horizontal`, `chevron-down`), "Search" (`search`), "Clear all" |
| 5 | Filters panel | Priority select (Any priority / High / Medium / Low); Due date from–to; Filed date from–to (default the last 30 days) |
| 6 | Status tabs | All Claims 8 · New 3 · In Progress 3 · Completed 2 · Pinned Claims (`pin`) 0 |
| 7 | Filed range label | "Claims from last 30 days" |
| 8 | Table | Columns: Pin · Claimant (avatar, name, masked SSN `XXX-XX-4821`) · Claim ID · Priority (dot + label) · Status pill (New / In Progress / Completed) · Due ("Today" highlighted / "Tomorrow" / date) · AI confidence (% + bar; high styling ≥ 80%) · Action (`arrow-up-right`) |
| 9 | Results count | "Showing 1–5 of 8 claims" |
| 10 | Pagination | Previous (`chevron-left`), page numbers, Next; 5 per page |
| 11 | Claim Adjudication | Primary button in the Assigned claims header (`gavel`) |

### 4.2 Buttons and interactions

| Control | Trigger | Result | Rule |
|---|---|---|---|
| Search boxes | Typing | Filter by claim ID / claimant name / priority, status, issue, employer | Apply 300 ms after typing stops (PRD); claimant name never in the URL |
| ✕ in a search box | Click | Clears that box and refocuses it | — |
| Filters | Click | Opens / closes the filters panel | `aria-expanded` |
| Search | Click | Applies the boxes and filters; returns to page 1 | — |
| Clear all | Click | Clears every box and filter; restores the 30-day filed range | — |
| Status tab | Click | Shows all, one status, or pinned claims; returns to page 1 | `role="tab"`, `aria-selected`; counts from the API for the current filters |
| Column header | Click | Sorts ascending, then descending; the arrow shows the direction | `aria-sort`; Due sorts Today, Tomorrow, then by date; server-side sort in React |
| Pin | Click | Pins / unpins; updates the Pinned count; refreshes the Pinned tab if open | `aria-pressed`; saved on the server (the prototype loses pins on reload) |
| Row | Click, Enter or Space | Opens the claim drawer ([§4.3](#43-claim-drawer)); row marked selected | Clicks on the pin or ↗ don't open it |
| ↗ (row action) | Click | Opens `/claims/:claimId` | Accessible name "Open <name> claim" |
| Claim Adjudication | Click | Opens the claim file — the next claim in the queue (`Q1`); until NHES answers, the first not-completed claim (A10) | In the prototype every row opens the same sample claim |
| Pagination | Click | Previous / page n / Next | Disabled at the ends; the previous page stays visible while loading |

### 4.3 Claim drawer

| Element | Content |
|---|---|
| Header | Eyebrow "Selected claim", claimant name (`h2`), claim ID, ✕ "Close claim details" |
| Claim overview | Issue · Benefit week · Claim amount · Employer · Filed (On time / Late) · Due (with time) |
| AI assessment | Confidence score with bar; documents count (`paperclip`) and latest evidence note |
| Footer | "Review claim" (`arrow-right`) → claim file |

Closes with ✕, the backdrop or Escape. Closes automatically when the selected row leaves the current page. Empty agency fields are hidden.

### 4.4 States

| State | Message |
|---|---|
| Pinned tab empty | "No claims here yet" · "Pin a claim from another tab to keep it close at hand." (`pin-off`) |
| No match | "No claims to show" |
| Loading | 4 skeleton cards, 5 skeleton rows |

**Note:** the prototype's default filed range ("last 30 days" from today) hides its August-2026 sample rows. The design screenshots were taken with the browser date set to 08/28/2026. Mock data must use relative dates (`R9`).

### 4.5 As built (M4, 1 Dec 2026)

**Approved by the project owner and merged, 1 Dec 2026.** The findings and new texts below still await decisions.

Built on the mock layer and checked against the prototype at 1440, 1280 and 1024 px (the prototype's clock set to 08/28/2026 so its rows show). Layout matches within 4 px at all three widths.

| Prototype | React Dashboard | Why |
|---|---|---|
| "ClaimInsights" / CI brand | "DecisionInsights" / DI; the DI mark narrows to fit the longer name, as on the prototype claim file page | `Q2` |
| Opens with no rows today (its fixed August dates fall outside "last 30 days") | Mock claims dated relative to today; the 8 prototype claimants always show | `R9` |
| Summary cards and tab counts are fixed text that contradicts the rows | Worked out from the data; tab counts follow the current search and filters | `DI-FR-DB-02`, `-06` |
| Search filters on every keystroke | Applies 300 ms after typing stops, or at once with Search | `DI-FR-DB-03` |
| Search boxes not kept anywhere | **All three search boxes stay in memory only**, because the claim ID and general boxes can hold a name too; tab, panel filters, sort and page are in the URL | `DI-FR-DB-14`, docs/07 §7 |
| Pins lost on reload | Saved through the API (mock for now); a refused pin is undone with a message | `DI-FR-DB-09` |
| Drawer doesn't move or trap focus | A modal drawer: focus moves in, is trapped and returns to the row | `DI-FR-SH-06` |
| Rows have no focus style | Inset focus ring (Proposed) | WCAG 2.4.7 |
| Due sorts alphabetically | Today, Tomorrow, then by date | `DI-FR-DB-08` |
| Empty state shows the Pinned text for every empty list | Pinned tab: the Pinned text; other tabs: "No claims to show" | §4.4 |
| Drawer shows the document count without "documents" after a selection (prototype bug) | "4 documents" | — |
| Every link opens one sample claim | ↗, Review claim and Claim Adjudication open `/claims/:claimId`, a **temporary "Claim file" page until M5**; Claim Adjudication opens the first not-completed claim, due soonest (A10) | `DI-FR-DB-11`, `Q1` |
| No loading or error states | Skeletons (4 cards, 5 rows); error panels with Retry and the reference | `DI-FR-SH-08`, `-09` |

**New texts (no design; wording to approve):**
- Pin refused: "We couldn't update the pin. Please try again." (error toast; its red style is Proposed)
- Claim Adjudication with nothing to open: "There are no claims waiting for adjudication."
- Error panels: the shared error messages, "Reference: …" and "Retry" (§2.8)
- Temporary claim page: "Claim file", "The claim file is built in the next steps (milestone M5).", "Back to the Dashboard"
- Completed today with none yet: "None yet"

**Verify:**
- The header's "n claims awaiting review" shows the same number as My queue (all assigned claims), as the prototype does.
- The drawer keeps the prototype's date forms ("Aug 8, 2026", "Nov 29 · On time", "Today · 4:00 PM") rather than MM/DD/YYYY (docs/07 §8).
- "Avg. age" is counted from the filed date in the mock.

**Findings for the project owner** (kept as in the prototype; §17.3): grey text contrast, the 1024 px cut-off and the narrowed DI mark.

## 5. Claim file — page layout — `/claims/:claimId`

*(Design §3, §4a. Wireframe `01-page-layout.svg`.)*

| Area | Initial state |
|---|---|
| Overview | Expanded, showing the summary |
| Eligibility Recommendation | Expanded; every issue card closed |
| Decision | **Collapsed** (`DI-FR-DC-01`) — **Verify:** the prototype markup starts it expanded |
| Right rail widgets | Expanded |
| Adjudication | Locked until the reflection-question step is complete |

**Exit points:** Back arrow; Dashboard in the sidebar; Sign Out.

**Section collapse:** each section header has a "Collapse" / "Expand" button (`chevron-up` / `chevron-down`) with `aria-expanded`.

## 6. Overview

*(Design §4b, §5a; `DI-FR-OV-*`. Wireframe `02-overview-summary.svg`; screenshots `01`–`06`.)*

### 6.1 Header and tabs

| Element | Behaviour |
|---|---|
| Title | "Overview" · "AI generated summary of the claim" |
| Tabs | Conversation (`messages-square`) · Documents (`paperclip`) with a count, e.g. "6" · Conclusion (`file-check`). A tab replaces the summary; a round ✕ ("Close and go back to the overview") returns to it |
| Collapse | Collapses the section; the tabs hide while collapsed; expanding always returns to the summary |

### 6.2 Summary — Claim Insights

| Row | Sample | Rule |
|---|---|---|
| Reported circumstance | Chip "Hospitalization + childcare" (`activity`) | — |
| Conversation quality | ★★★★☆ "Good 4 / 5", "18 critical facts · 2 unresolved" | Text alternative "Conversation quality: 4 out of 5, Good"; source `Q24` |
| Document quality | ★★★☆☆ "Fair 3 / 5" | Source `Q24` |
| Current status | Chip "0 issues resolved of 3" | Grey at none, amber while some are decided, green when all are (`DI-FR-OV-04`) |
| Documents received | "6 of 7 received · 1 missing" | — |
| Reflection questions | Chip (e.g. "Answered") | Reflects the real status (the prototype always shows "Answered") |
| Adjudication Readiness | Meter "76%" with an (i) button | `role="meter"`; hover or focus the bar or (i) to open the breakdown |

**Readiness breakdown popover:**
- Title: "How Adjudication Readiness is calculated"
- Table columns: Issue · Facts · Documents · Questions · Readiness
- Sample rows: Able 5/7 · 2/3 · None · 79% — Available 2/4 · 1/2 · 1/1 · 67% — Work Refusal 3/4 · 2/3 · 1/1 · 81%
- Note: "Each issue is the average of facts established, related documents received and reflection questions answered. Overall is the average of the three issues."
- Colours: red < 60%, amber 60–79%, green ≥ 80%. The formula is subject to `Q4`.

### 6.3 Summary — Attention Required

| Element | Behaviour |
|---|---|
| Header | "Attention Required" · "Review each flag, then select Resolve"; open-flag count (red while any are open, green at zero; tooltip "n open · n resolved · n no resolution needed") |
| Flag row | Title button (expands the full text), severity tag (High / Medium / Low with an icon: `octagon-alert` / `triangle-alert` / `info`), Resolve button |
| Order | Open before done; then High → Medium → Low; then server order |
| Sample flags | "Childcare evidence not collected" (HIGH) · "Date discrepancy" (MEDIUM) · "Availability not verified" (MEDIUM) · "Unsigned employer response" (LOW) |

**Resolve popover** (under the row's button; above it if there is no room):
- Eyebrow "RESOLVE FLAG"
- The flag name and description
- "Resolution Note" "Optional" (placeholder "e.g. Add text here…", counter "0 / 200")
- "No resolution needed" checkbox
- Cancel / Resolve

| Control | Result |
|---|---|
| Resolve (row) | Opens the popover; the row reads "Resolving…"; pressing it again cancels |
| Resolve (popover) or Ctrl+Enter | Saves as **Resolved**: green, a tick, not struck out; shows the note (or "Resolved without a note."), the date and time, and the resolver's initials |
| No resolution needed (ticked) | Disables the note; the button reads "Mark no resolution needed"; saves as struck out with "No action needed" ("Marked as no resolution needed.") |
| Cancel / Esc / click outside | Closes and leaves the flag open; asks "Are you sure you want to cancel? Everything you entered will be cleared." first when anything was entered |

Done flags move to the bottom and cannot be reopened. Saved with `POST …/flags/{flagId}/resolve`, optimistic with rollback.

### 6.4 Conversation tab

| Element | Behaviour |
|---|---|
| Toolbar | "Facts found in this conversation" with a summary; issue chips All · Able To Work · Available For Work · Work Refusal, each with a count; "Expand all" / "Collapse all" |
| Messages | Assistant ("ClaimInsights Assistant", CI avatar) and claimant turns with timestamps (e.g. "08/09/2026 10:15 AM"); supporting words highlighted per issue colour |
| Fact lines | Under each claimant answer: "n facts found" toggle; each fact shows its issue tag, label, value and sources (Conversation / document name / "No document uploaded") |
| Chip | Shows one issue's facts and dims unrelated answers; `aria-pressed`; selecting the active chip again shows all |

Design v1.3: fact lines are **open by default** in the Overview conversation (the prototype markup starts them closed but its script opens them on load, prototype-new.js 1603 — corrected at M5b). Text is rendered as text, never HTML.

### 6.5 Documents tab

A grid of document cards: type icon (`file-text` / `image` / `messages-square` for the transcript), name, date and size (or "Transcript"), and **View** → document viewer ([§14.1](#141-document-viewer-new)). Sample: Hospital Discharge Summary.pdf · Doctor's Note.pdf · Conversation Transcript.pdf · Schedule Confirmation.pdf · Work Search Record.png · Employer Response.pdf.

### 6.6 Conclusion tab

"Overall Conclusion" paragraph, then "Review Claim Summary" paragraphs.

### 6.7 As built (M5a, 1 Dec 2026)

*(Project owner decisions, 1 Dec 2026: M5 is reviewed in two parts — **5a** the page layout, top bar, notice centre and Overview summary; **5b** the Overview tabs. Controls whose target comes in a later step are shown as in the prototype and open a temporary "built in a later step" note. Every Dashboard claim opens Paul Nader's sample claim file, as in the prototype.)*

Built on the mock layer and checked against `claim-file-process-new.html` at 1440, 1280 and 1024 px: the top bar, Overview header, tabs, Claim Insights, readiness bar, Attention Required and flag rows match within 4 px (most exactly). The rail (M8), Eligibility Recommendation (M6) and Decision (M10) are not shown yet.

| Prototype | Built | Why |
|---|---|---|
| Notices: full text only through a mouse `title`; only one kind has ✕ | Each notice can be focused; the full text shows on hover and keyboard focus; every notice has ✕ and returns when the message changes | `DI-FR-SH-04`, WCAG 1.4.13 / 2.1.1 |
| Readiness popover vanishes when the pointer moves onto it | Stays while hovered; Esc closes it; the bar is described by it | WCAG 1.4.13 |
| Reflection questions chip always "Answered" | The real status, with the prototype's own status labels (Open, Awaiting Response, Response Received, Answered on Call, …); "No questions" is new | `DI-FR-OV-03` |
| Resolve button named "Mark as resolved: …" | Named "Resolve: …" / "Resolving…: …" / "No action needed: …" — the name starts with the visible text | WCAG 2.5.3 |
| Resolve button is a `role="checkbox"` | A button that opens the popover (`aria-expanded`); done flags have a disabled button | ARIA |
| Overview tabs have no tab panel or arrow keys | `tablist` / `tabpanel`, arrow keys, one tab stop | APG tabs |
| History opens the Claimant History drawer | Opens a "built in a later step (M8)" note | Owner decision |
| Overview tabs open their panels | Open a "built in a later step (M5b)" note with the round ✕ | Owner decision |
| Sample dates in August 2026; Week Ending / Filed On fixed | Dates from Paul Nader's Dashboard row, relative to today | `R9` |
| Status pill in the top bar (hidden) and "Test: Simulate claimant response" | Not built | §2.3 |
| "Good 4 / 5," (trailing comma) | "Good 4 / 5" | Typo |

**New texts (no design; wording to approve):** the "This part is built in a later step (milestone …)." note; "We couldn't save this flag. Please try again." (error toast); the reflection chip label "No questions"; "No flags to review."

**Verify:** the notice date format follows docs/07 §8 ("· 10/27/2026, 03:15 PM"; the prototype used "•"); the Resolve popover arrow has no border (Radix arrow).

### 6.8 As built (M5b, 1 Dec 2026)

The three Overview tabs, checked against `claim-file-process-new.html` with each tab open at 1440, 1280 and 1024 px: the panel, ✕, toolbar, chips, Expand / Collapse all, messages, fact lines, document cards and the Conclusion box match within 4 px (most exactly). **M5 is complete with this step.**

| Prototype | Built | Why |
|---|---|---|
| Answers, highlights and facts typed into the page | Come from the API: highlights are character ranges; all text is shown as text, never HTML | `DI-FR-OV-11`, security |
| With an issue chip chosen, the other issues' facts still show (the rule meant to hide them no longer applies) | Only the chosen issue's facts show; unrelated answers are dimmed; other highlights muted | `DI-FR-OV-12` |
| Claimant avatar has no name; the CI avatar's name varies | Both avatars are decorative: the name is written beside each message | WCAG 1.1.1 |
| Document dates in May 2026 for an August claim | Received on the claim's filed date | `R9` |
| View does nothing | Opens a "Document viewer — built in a later step (M8)" note | Owner decision |
| Documents tab count typed in ("6") | Counted from the document list | — |
| Chips without a group name; toggles without `aria-controls` | Chips in a named group with `aria-pressed`; each "n facts found" toggle controls its list | WCAG 4.1.2 |

**New texts (wording to approve):** "No messages in this conversation.", "No documents", "Document viewer" (note title), "Source: …" (chip tooltip).

**Sample-data note:** the prototype's sentences keep their own August dates ("week ending August 8", "08/03") word for word, while the header, timestamps and document dates follow today. The real API will send consistent data.

## 7. Eligibility Recommendation

*(Design §4c, §5b; `DI-FR-EL-*`. Wireframe `03-eligibility-issue.svg`; screenshots `07`–`12`.)*

### 7.1 Section and issue rows

| # | Element | Behaviour |
|---|---|---|
| — | Header | "Eligibility Recommendation" · "Review per-issue evidence before determination"; Collapse |
| 1 | Issue | Short name with icon: Able (`activity`), Available (`calendar-check`), Work Refusal (`briefcase-business`); full name on hover |
| 2 | Claimant answer | "Claimant Answer:" pill — Yes / No |
| 3–5 | AI Recommendation pill | "AI Recommendation:" with decision (Allow / Deny, only when the answers differ), sub type ("Illness or Injury" or "No issue") and confidence (whole %); hover or focus shows "AI recommendation: Deny · Sub type: Illness or Injury · AI confidence: 98%"; narrow card → "AI:" and the sub type shortened with "…" |
| 6 | Show More / Show Less | Opens or closes the issue (`aria-expanded`) |

The sub-issue and recommendation rule is in [02 §4.5](02-prd.md#45-claim-file--eligibility-recommendation). Sample: Able (claimant Yes, AI No) → "Illness or Injury", Deny, 98% · Available → "No issue", 94% · Work Refusal → "No issue", 88%.

### 7.2 Tabs inside an issue

| Tab | Content |
|---|---|
| Facts (default) | Table: ClaimInsights question · Claimant Answer · Remark (`ESTABLISHED` / `NOT_PROVIDED`) · Evidence · Confidence (centred). A missing value shows "-" |
| Conversation | Only the turns relevant to this issue, with their facts ("Facts found in this conversation", Expand all) |
| Documents | Documents linked to this issue, with View |
| Analysis | [§8](#8-analysis-tab-and-trace-drawer) |
| Conclusion | Subtype badge; Summary headline + text; Reason; Key Findings ("**title** — evidence") |
| Notes | "Add a note for <Issue>…" + **Save Note** (`save`); the issue's notes with author and time; empty: "No notes for this issue". A round ✕ next to the Notes tab closes Notes and returns to Facts |

The active tab is remembered per issue while the page is open. A saved issue note also appears in the rail Notes feed, tagged with the issue name.

### 7.3 As built (M6, 1 Dec 2026)

Checked against `claim-file-process-new.html` at 1440, 1280 and 1024 px with the rows closed, Able open, and each tab: the section, header, Collapse, the three rows, both pills, Show More, the tab bar, the Notes tab, the Facts table and its rows, and the Conclusion, Notes and Conversation panels match within 4 px. At 1280 px the card is narrow and the label shortens to "AI:", as in the prototype. The Documents panel is shorter on purpose (below). The section opens with every issue closed; nothing in it is locked (the lock applies to the Decision controls, M10).

| Prototype | Built | Why |
|---|---|---|
| Rows, pills and sub types typed into the page; no code applies the sub-issue rule | Rows come from the API; **the sub-issue and recommendation rule is code** (`issueRules.ts`), unit-tested on the four answer combinations and "insufficient basis" | `DI-FR-EL-03`, [02 §4.5](02-prd.md#45-claim-file--eligibility-recommendation) |
| Pill details only through the mouse `title` | Details show on hover and while the row has keyboard focus; Esc hides them; screen readers get them as the row's description | `DI-FR-EL-04`, WCAG 1.4.13 |
| "Work Refusal" has no full-name hover | All three rows have it | Consistency |
| Work Refusal "No" pill coloured green (wrong class) | Red "No" pill | Sample-data defect |
| A 50% fact confidence shown amber | Red below 60 % | `DI-FR-EL-06` |
| On a narrow card the sub type is cut off in the middle ("ess or Inj") | Ends with "…" ("Illn…") | §7.1 |
| Tabs without a tab-panel link or arrow keys; the panel can't take focus | `tablist` / `tab` / `tabpanel`, arrow keys, Home / End; the panel takes focus so a long panel can be scrolled from the keyboard | APG, WCAG 2.1.1 |
| Able lists its two documents twice | Each document once | §7.2 |
| Notes unlimited and lost on reload | Up to 500 characters (`docs/06` §4.3); an empty note isn't sent (focus goes back to the box); saved through the API and shown at once, taken back with a message if saving fails | `DI-FR-EL-12` |
| Analysis tab | A "built in a later step (milestone M7)" note | Owner decision (later steps) |

The issue Conversation tab counts the answers that produced facts for that issue, as the prototype does: Able "6 facts from 4 answers", Available "3 facts from 3 answers", Work Refusal "5 facts from 4 answers". Saved issue notes will also appear in the rail Notes widget when it is built (M8).

**New texts (wording to approve):** "No recommendation — insufficient basis" (pill, when the AI package reports an insufficient basis; `DI-FR-EL-03`), "We couldn't save this note. Please try again.", and the screen-reader names "Note for <Issue>", "Notes for <Issue>", "<Issue> facts" and "<Issue> details". All other texts, including the hover details, are the prototype's.

**Verify (sample data):** the Able row recommends **Deny** (claimant Yes, AI No → "Illness or Injury"), while its Conclusion says "No disqualifying condition identified". Both are kept word for word from the prototype; the real API will send consistent data.

## 8. Analysis tab and trace drawer

*(Design §4d; `DI-FR-AN-*`; prototype `js/ai-analysis-brief.js` (ported from `ai-analysis-lab.html`, layout "Briefing"). Wireframe `03b-eligibility-analysis.svg`; screenshots `10`, `10a`, `10b`.)*

### 8.1 Analysis briefing

| # | Element | Behaviour |
|---|---|---|
| 1 | Summary chips | AI confidence (e.g. 98%) · "4/7 facts established" · "4 findings · 3 policies cited"; "--" when unavailable |
| 2 | Facts table | ID · Fact · Finding · Status · Evidence · Policy · Confidence, with a count |
| 3 | Fact ID (e.g. A1) | Opens that fact in the drawer |
| 4 | Status | Established / Partial / Disputed / Missing; partial and disputed carry a note, e.g. "Claimant also said 'entire week'" |
| 5 | Evidence chips | Conversation · Discharge · Dr. note · Work search · Schedule · Employer; each opens the exact source text; "None" when nothing supports the fact |
| 6 | Policy (e.g. POL-AB-002) | Opens the policy clause with the relied-on text highlighted |
| 7 | Findings and Evidence | # · Finding / conclusion · Related facts · Policy · Conf. · **Full trace** |
| 8 | Full trace | Opens the drawer for that finding |

### 8.2 Trace drawer

| # | Element | Behaviour |
|---|---|---|
| 9 | Drawer | Slides in from the right; ✕, Esc or a click outside closes; nothing inside opens another page; Back when navigating within the drawer |
| 10 | Summary | Confidence, policy and evidence chips, AI Reasoning in plain language, "View policy in context". Chips marked ◎ jump to that step in the trace path and keep it selected; other steps dim; "Selected ✕", the chip again, any fact tab or Esc clears it |
| 11 | Trace path | Related facts tabs (lead fact first, e.g. A3 · A4 · A7) switch the trace in place. Each trace: Fact → Conversation (claimant's words, verbatim, e.g. "M-0048") → Evidence (document extract, e.g. "E-002 · Doctor's Note.pdf") → Policy clause (e.g. "POL-AB-001 · Able to Work § 3.1"). Relied-on words highlighted (`<mark>`); contradicting evidence and documents dated outside the claim period flagged in red with a text label; missing documents show "not on file" |

Legal citations under Analysis: **Could**, pending `Q12`. The analysis data source: `Q11`.

### 8.3 As built (M7, 1 Dec 2026)

Checked against `claim-file-process-new.html` (the Analysis tab of each issue, built from `js/ai-analysis-brief.js`) at 1440, 1280 and 1024 px. These all match within 4 px:

- the summary chips, the Facts and Findings cards and their rows
- the drawer frame and header
- the Finding page: Summary, AI Reasoning, Trace path, the related-facts tabs and the steps
- the first card of the Fact, Conversation, Evidence and Policy pages

Data: a PLACEHOLDER built from the prototype sample, as the project owner decided for `Q11`.

| Prototype | Built | Why |
|---|---|---|
| All data and text in one script, inserted as HTML | From the API (placeholder); all text shown as plain text; highlights are character ranges shown with `<mark>` | Security, `DI-FR-AN-11` |
| "—" for a missing confidence | "--" | `DI-FR-AN-01` |
| Evidence chips and ↗ / ↓ links named only by their text; the tip "Open grounding" / "Show in the trace path" by mouse only | Buttons whose names say what they open, starting with the visible text (e.g. "Discharge: open the source text", "POL-AB-001: Show in the trace path"); chips that jump report whether they are selected | `DI-FR-AN-05`, WCAG 2.5.3, 4.1.2 |
| A jumped-to step is shown by colour only; focus stays on the chip; not announced | Also announced ("Selected in the trace path: Policy POL-AB-001") and focus moves to the step; "Selected ✕" is named "Selected: Clear highlight" | `DI-FR-AN-09` |
| Related-facts tabs without arrow keys or a panel link | `tablist` / `tab` / `tabpanel`, arrow keys, Home / End; the fact's question shows on hover (it is also in the panel) | APG |
| "Back" in the drawer | Not shown: nothing in the drawer opens another page (prototype comment of 16 Oct 2026), so there is nothing to go back to | §8.2 #9 |
| The drawer's scrolling body can't be reached by keyboard when it has no buttons (e.g. a Fact page) | The body takes focus, so it can be scrolled from the keyboard | WCAG 2.1.1 |
| The selected step's rail icon has a "filled blue" rule that a later rule overrides, so it never shows | Not built: the rendered look is kept | Parity |
| Drawer built at page load | The drawer's code loads the first time a link is used; the analysis loads when the Analysis tab first opens | `DI-FR-AN-13` |

"Not on file" (a missing document) is built and tested, but the sample never shows it: no fact or finding in the sample lists the missing Employer records. Legal citations (`DI-FR-AN-12`) are not built, pending `Q12`.

**New texts (wording to approve):**

- the screen-reader names of the links and chips (e.g. "A3: open the fact", "Full trace: finding 1", "POL-AB-001: Show in the trace path", "Selected: Clear highlight")
- the announcement "Selected in the trace path: …"
- the table names "<Issue> facts with evidence" and "<Issue> findings"

All visible text is the prototype's.

**Sample-data notes:**

- **Dates kept as in the prototype:**
  - Message times use the claim's filed date, as in M5b.
  - Document dates stay as the prototype gives them (05/20/2026, 05/09/2026, 08/09/2026), because their flags compare them with the sentences' August dates ("earlier than the 08/03 injury").
- **Verify:** the Schedule Confirmation is dated 05/09/2026, also outside the claim period, but the sample gives it no flag. The flags will come from the API (`DI-FR-AN-11`).
- **Verify:** the Able summary chip shows 98%, the AI recommendation confidence in the package (97.75, rounded).

## 9. Reflection Questions step

*(Design §4e, §4f, §8; `DI-FR-RQ-*`. Wireframes `04-reflection-questions.svg`, `04b-reflection-handle.svg`; screenshots `14`–`21a`.)*

### 9.1 Card and question preview

| # | Element | Behaviour |
|---|---|---|
| 1 | Title | "Reflection Questions" with "n AI Generated" (`sparkles`) |
| 2 | Status line | "Resolve before making a decision", or a live countdown / call-window line; a polite live region |
| 3 | Header buttons | **Send to Claimant** (`send`) · **Call Claimant** (`phone`) · **Skip Questions** (`arrow-right`); the open option is highlighted (`aria-pressed`) |
| 4 | Chevron | Collapses / expands the open option's rows (`aria-expanded`) |
| 5 | Questions | Read-only preview (no tick boxes) until an option is picked; then checkboxes: AI questions start **unticked**, added questions start **ticked**. Origin badge "AI Generated" / "Adjudicator". Sample: "Was Paul available after discharge?", "Did Paul refuse suitable work?" |
| 6 | Add question | Input "Type your question here…" + **Add** (`plus`); adds an "Adjudicator" question, also shown in the rail widget; removable with the trash icon after "Are you sure you want to remove this question?" (red). Only unsent adjudicator questions can be removed. Fact linkage: `Q23` |
| 7 | Cancel | Clears what was entered and returns to the preview; asks the red cancel question first when anything was entered |

Switching between Send and Call clears what was entered; logged calls stay.

**Prototype only:** the prototype also has a "Choose how to proceed" dropdown and a "Proceed without Reflection Questions" button that applies with no confirmation. The design's three header buttons replace them; only "Skip Questions" with its confirmation ships (`Q29`, answered).

### 9.2 Send to Claimant

| Control | Trigger | Result | Rule |
|---|---|---|---|
| Send to Claimant (footer) | Click | Sends the ticked questions straight away (no confirmation); workspace message "Send to Claimant: N questions sent." | Disabled until a question is ticked; hint "Select at least one question" |
| — | After sending | Questions view-only; header "Awaiting response"; status line "Sent date time · response due in 47h 59m" counting down; the rail marks each question **Sent**; adjudication stays locked | Countdown from the server `deadlineAt` (48 h, `Q5`, `Q22`); polling every 30 s; refetch at zero |
| — | Claimant replies | Status `received`; the card leaves Decision; **View Responses** appears highlighted with NEW | [§9.5](#95-after-the-step-and-view-responses) |
| — | Deadline passes | The server closes the request; notice "Reflection question request closed without response · date time"; adjudication unlocks | The browser never decides expiry |

Rounds: an initial round plus one follow-up round (`Q10`). After a response, the backend may add AI follow-up questions as round 2.

### 9.3 Call Claimant

| # | Control | Behaviour |
|---|---|---|
| 1 | Call Claimant | The open option |
| 2 | Status line | e.g. "1 unanswered call · call window ends 10/30/2026, 12:00 AM" |
| 3 | Call outcome | Call answered (`phone-call`) / No answer (`phone-missed`); nothing selected at first |
| 4 | Attempt counter | "Call attempt n of 2"; at the limit it turns red and both outcomes lock |
| 5 | Message left (No answer) | Checkbox: "I left a message asking the claimant to call back before 10/30/2026, 12:00 AM." The deadline is set by the system — 2 full business days from 12 AM tonight, Saturday and Sunday skipped; later attempts keep the deadline of the first. Wording per `Q9` |
| 6 | Additional message | Optional text, ≤ 300 characters, added to the message |
| 7 | Contact attempts | "Call 1 · No answer · I left a message … " with the date and time |
| 8 | Log attempt (`phone-missed`) | Available once Message left is ticked (hint "Tick the message you left for the claimant first"); saves straight away and returns the card to the preview |
| 9 | Call answered | Ticking a question picks Call answered automatically |
| 10 | Claimant response | A "CLAIMANT RESPONSE" box under each ticked question |
| 11 | Save Responses | Disabled until Call answered is chosen, a question is ticked and every ticked question has a response (hint "Select a question and enter the claimant response"); saves straight away; status `handled` |

At the limit: "Call attempt limit reached (2 of 2). Choose Send to Claimant to send the questions to the claimant portal, or proceed without." Switching to Send to Claimant after missed calls restarts the deadline from the send time. When the call window passes: notice "Claimant not reached by phone — closed to decision · date time".

### 9.4 States

*(Design §8 "Reflection Questions card".)*

| State | Header | Status line |
|---|---|---|
| Not yet reviewed (`need_review`) | Send to Claimant · Call Claimant · Skip Questions | "Resolve before making a decision" |
| Option open | The open option highlighted | "Resolve before making a decision" |
| Sent (`sent`) | "Awaiting response" | "Sent date time · response due in 47h 59m" (counts down) |
| Unanswered call logged | Send to Claimant · Call Claimant · Skip Questions | "1 unanswered call · call window ends 10/30/2026, 12:00 AM" |
| Response received or answered on a call (`received`, `handled`) | The card leaves the Decision section; View Responses shows it again | The rail shows how the step was resolved |
| Skipped or closed (`proceeded`, `closed`) | The card leaves the Decision section | The rail shows how the step was resolved |
| No questions (`no_questions`, Spec §5.2) | **TBD** — the design has no state; the prototype rail shows "No reflection questions available · No AI or adjudicator questions to display." and the decision stays locked until Skip is recorded (Spec §4.3.4) | — |
| Deadline expired (`deadline_expired`, Spec §5.2) | **TBD** — Design v1.3 closes automatically (`closed`); keep only if the backend keeps this status (`Q22`) | — |

### 9.5 After the step and View Responses

| Situation | View Responses (Decision header, left of Collapse) |
|---|---|
| No answers yet (not reviewed, sent and awaiting, skipped, or closed without a reply) | Hidden |
| Claimant replied, responses not yet viewed | Highlighted green with a **NEW** tag; tooltip "New claimant response received" |
| Responses viewed, or answers saved on a call | Plain button; reads "Hide Responses" while the card is open |

The responses card is read-only. It is titled "Reflection Question Responses" (Send to Claimant) or "Record of Reflection Questions" (after a call), and shows each answer with who gave it and when. It has no count or status pills. "Viewed" is saved on the server (`Q13`).

### 9.6 As built (M9a, 2 Dec 2026)

Built on `feature/m9a-reflection-send`: the Decision section frame and the Reflection Questions step without Call Claimant (that is **9b**). Compared side by side with the prototype at 1440, 1280 and 1024 px (within 4 px) and with design screenshots `13`–`17b`, `21` and `21a`.

**What is built:**

- **Decision section** below Eligibility, hidden on the read-only previous-week page. Header: the gavel icon, "Decision", "Review each issue determination, edit text if needed, then Allow or Deny", **View Responses** (only when there are answers) and Collapse.
- **Reflection Questions card:** the preview ([§9.1](#91-card-and-question-preview)); **Send to Claimant** with tick boxes, Add question, remove with the red confirmation, Cancel (red confirmation when anything was entered) and the footer Send with its hint ([§9.2](#92-send-to-claimant)); **Skip Questions** with its confirmation; the awaiting view with the countdown.
- **After the step:** the card leaves the section; View Responses with NEW and the responses card ([§9.5](#95-after-the-step-and-view-responses)); "viewed" is saved on the server (`Q13`).
- **The three issue rows, Adjudicator Notes ("0 / 2000 characters") and Complete** are shown as designed. While the decision is locked they are faded and unavailable, and "Adjudication process locked" shows on hover and keyboard focus. Their actions come in M10: until then a row, the notes box and Complete open the "built in a later step (M10)" note. **Call Claimant** opened the same note until 9b ([§9.7](#97-as-built-m9b-2-dec-2026)).
- The rail's **Review Reflection Questions** link opens Decision, scrolls to the card and moves focus to it.
- **Updates:** the page checks the reflection state every 30 s while the questions are out, once just after the deadline, and when the window regains focus ([04 §7.1](04-technical-architecture.md#71-server-state-and-polling)). The countdown runs from the server's `deadlineAt`; the browser never decides that the deadline has passed.
- **States:** a skeleton while loading; the shared error panel with Retry; a failed save shows "We couldn't save this change. Please try again." (or, on a 409, "The reflection questions changed elsewhere. The latest status is shown.") and nothing changes; "No reflection questions" uses the prototype rail text (the design has no state, §9.4).

**Differences from the prototype:**

- The prototype's `title` tooltips on the header and footer buttons are not carried over: they show on mouse hover only, and the design has none. The hints the design does have ("Select at least one question", "Adjudication process locked", "New claimant response received") show on hover **and** keyboard focus.
- The workspace message "Send to Claimant: 2 questions sent." is shown as a toast, because the card moves to the awaiting view at once and the prototype's footer status line goes with it.
- The awaiting view follows design screenshot `15` (the sent questions marked "Sent … • View-only") rather than the prototype's sent list, so its height differs from the prototype; position and width match.
- Decision opens collapsed, like the other sections below the Overview; Review Reflection Questions and View Responses open it.
- The countdown is announced to screen readers in calmer steps ("about 48 hours", "about 15 minutes") instead of every second (`CMP-A11Y-04`).
- The NEW tag pulses as in the prototype; the pulse stops for people who ask for reduced motion.

**New texts (wording to approve):**

- visible: "• View-only", "• Window closed", "Sent {date}", "We couldn't save this change. Please try again.", "The reflection questions changed elsewhere. The latest status is shown."
- screen-reader names and hints: "Collapse reflection questions" / "Expand reflection questions", "Remove question", "View Responses, new claimant response", "Answers" (the answer list), the row summary "Sub type: … AI recommendation: … Adjudicator decision: Pending.", and the spoken countdown ("Response due in about 47 hours")

**Finding (§17.3):** the faded rows, notes and Complete fall below the contrast minimum while locked, as in the prototype.

### 9.7 As built (M9b, 2 Dec 2026)

Built on `feature/m9b-call-claimant`: Call Claimant ([§9.3](#93-call-claimant)). Compared side by side with the prototype at 1440, 1280 and 1024 px (within 4 px) for the Call view, Call answered with two responses, No answer with the message ticked, the view after one logged call and the limit view, and with design screenshots `18`, `19`, `20` and `20a`.

**What is built:**

- **Call Claimant** (header button, highlighted while open): the "Call claimant" row with **Call answered** / **No answer** (nothing picked at first) and the chip "Call attempt 1 of 2".
- **Call answered:** tick boxes and Add question. Ticking or adding a question picks Call answered and opens a "CLAIMANT RESPONSE" box under it. **Save Responses** is unavailable until a question is ticked and every ticked question has a response (hint "Select a question and enter the claimant response" on hover and keyboard focus); it saves straight away. The step becomes `handled`: the card leaves the section, the decision unlocks, the notice reads "Reflection questions answered on a call with the claimant · date time", **View Responses** is plain and opens "Record of Reflection Questions / Responses captured on behalf of the claimant" with each answer marked "Paul Nader (via Sarah Johnson)", and the rail reads "How we proceeded · Called claimant".
- **No answer:** the questions and Add question are hidden. The message-left checkbox shows the server's call-back date (`callBackBy`, G10); Additional message takes up to 300 characters. **Log attempt** is unavailable until the message is ticked (hint "Tick the message you left for the claimant first"), saves straight away and returns the card to the preview. The status line then reads "1 unanswered call · call window ends date time", and the logged calls are listed in the Call claimant row ("Call 1 · No answer", the message, any additional message and the time). Later calls keep the first call's deadline.
- **Limit:** after 2 unanswered calls (`maxCallAttempts`, a server setting) the chip turns red, both outcomes are locked, and the footer shows the limit message with Cancel only.
- **Call window end:** the page checks every 30 s while a window is open and once just after it ends. The server closes the step: the notice reads "Claimant not reached by phone — closed to decision · date time", the decision unlocks and the rail reads "How we proceeded · No contact on call". The browser never decides on its own that the window has ended.
- **Switching and Cancel:** switching between Send to Claimant and Call Claimant clears what was entered without asking, including questions added in that visit (they are removed on the server); logged calls stay. Cancel asks first when anything was entered (M9a rule).
- **Send to Claimant after missed calls:** the server clears the call window and runs the 48-hour deadline from the send time (N8).
- **Errors:** a failed save shows the M9a message and keeps everything typed.

**Differences from the prototype:**

- The call-back date comes from the server (`callBackBy`); the prototype works it out in the browser. The mock follows the working answer to `Q5`: 2 business days from the next 12 AM (agency time zone), weekends skipped, holidays not.
- Log attempt and Save Responses stay focusable while unavailable and show their hint on hover **and** keyboard focus; the prototype disables them and uses a `title` tooltip (mouse only). Same rule as the footer Send in M9a.
- Each response box stops at 2,000 characters (**Proposed**; the prototype has no limit). The API checks the same limit.

**New texts (wording to approve):**

- visible: "{claimant} (via {adjudicator})" on answers recorded on a call, for example "Paul Nader (via Sarah Johnson)"
- screen-reader names: "Claimant response to: {question}" (each response box)

**Finding (§17.3):** the grey text of the "Call attempt 1 of 2" chip is just under the contrast minimum, as in the prototype.

## 10. Decision for each issue

*(Design §4g; `DI-FR-DC-*`. Wireframe `05-decision-issue.svg`; screenshots `22`–`25`.)*

### 10.1 Section and issue rows

| # | Element | Behaviour |
|---|---|---|
| — | Header | "Decision" (`gavel`) · "Review each issue determination, edit text if needed, then Allow or Deny"; View Responses ([§9.5](#95-after-the-step-and-view-responses)); Collapse. **Collapsed on opening** |
| 2 | Issue row | Sub type, recommendation, **AI Reasoning** badge (`sparkles`; hover / focus shows the reasoning in a popover), Show More |
| 3 | Decision status | Pending → Allowed, Denied or Cleared once the issue is submitted |
| 4 | Hint | "Ticked means you agree with the AI. Select the edit icon ✎ to choose a different subtype or decision." — hidden once submitted |

### 10.2 Inside an issue

| # | Element | Behaviour |
|---|---|---|
| 5 | Accept Subtype card | A large tick box, the AI sub type and an edit (pencil) button; ticked by default. The edit button (or unticking) strikes through the AI value and shows the "New subtype" dropdown on the same row; focus moves to it; the edit button hides. Tooltip "Choose a different subtype / decision"; accessible name "Change the subtype (AI: …)". The card keeps its default look (no amber) |
| 6 | Accept Decision card | The same for the AI decision; the "New decision" dropdown offers Allow, Deny and Clear (`Q7`, `Q21`). "No issue" saves as Cleared. Ticking the box again restores the AI value. On a "No issue" issue, unticking Accept Subtype also unticks Accept Decision |
| 11 | AI REASONING (both ticked) | The full AI reasoning, then **Accept Reasoning** (`thumbs-up`; final — the label becomes "Reasoning Accepted") and **Add to Reasoning** (`message-square-plus`) |
| — | Add to Reasoning | Opens "Additional Reasoning" (placeholder "Add to the AI reasoning") with Cancel / **Save reasoning**; Save (or Ctrl+Enter) asks "Are you sure you want to save this reasoning?"; repeatable until accepted; each addition shows the adjudicator's name and time and cannot be edited; never copied into the determination text |
| 7 | YOUR REASONING (either unticked) | A heading in the AI REASONING style and a required text box (≤ 2000 characters, counter) replacing the AI reasoning |
| 8 | Determination text | "DETERMINATION TEXT" (`pencil-line`), prefilled with the AI text; help "AI generated · Please review and edit as appropriate because this text will be included in the determination text."; **Reset** (`rotate-ccw`) restores the AI text after "Are you sure you want to reset the determination text?" (red) |
| 9 | Summary | Next to Submit: e.g. "Able · Illness or Injury · Allow"; "No issue found" for a cleared issue; "Subtype not chosen" / "Decision not chosen" until picked |
| 10 | Submit <issue> | "Submit Able" / "Submit Available" / "Submit Work Refusal" (`send`). Disabled until every needed choice is made; the note says what is missing, e.g. "To record the decision, choose the decision and give your reasoning."; no confirmation. On submit: the issue locks, shows "Submitted" and its status, and closes |

The open issue panel is up to 560 px tall before it scrolls. Drafts autosave 800 ms after the last change (`DI-FR-DC-18`, Should; Saving… / Saved indicator).

### 10.3 Submit and notices

| Situation | Notice centre message | Result |
|---|---|---|
| Issue submitted, others left | "Issue: Allowed / Denied / Cleared (override) saved. n issues left to decide." (green) | The issue locks, shows its status and closes |
| Last issue submitted | "Issue: … saved. All issues are decided. Select Complete to finish the decision." (amber, stays up) | — |

"(override)" is added where the adjudicator changed the AI sub type or decision.

### 10.4 As built (M10a, 2 Dec 2026)

M10 is reviewed in two parts (project owner, 2 Dec 2026): **10a** the decision for each issue (§10.1–§10.3) and **10b** Adjudicator Notes and Complete ([§11](#11-complete)). 10a is built on `feature/m10a-issue-decision`. It was compared side by side with the prototype at 1440, 1280 and 1024 px (within 4 px) for an open issue, an override, Add to Reasoning and a submitted row; the design screenshots were not compared separately this time.

**What is built:**

- **Rows:** status pill Pending → Allowed / Denied / Cleared in the prototype colours; **Show More / Show Less** opens the issue (several can be open; the panel scrolls after 560 px). Edits are kept while an issue is closed.
- **AI Reasoning badge:** the popover ("AI Reasoning" and the text) shows on hover and when the row gets keyboard focus, closes with Esc and stays open while the pointer is over it. The badge stays inside the row button, as on the Eligibility rows (M6), so the reasoning is also part of the row's description for screen readers.
- **Inside an issue:** the hint, the two Accept cards (real tick boxes, pencil button, "New subtype" / "New decision" dropdown in the card, focus moved to it), AI REASONING with Accept Reasoning (final) and Add to Reasoning (confirmation, name and time on each addition), YOUR REASONING (required, counter), DETERMINATION TEXT with Reset (red confirmation; nothing to reset only moves focus to the text), the summary and Submit, all as §10.2.
- **Autosave:** 800 ms after the last change, with "Saving…" / "Saved" at the end of the hint line (announced politely). A `412` fetches the latest draft and applies the edit on top once (N13). A `409` shows "The decision changed elsewhere. The latest status is shown." and refreshes the draft and the lock (N12). Any other failure shows "Not saved. Retry" there and a toast; the edits stay on screen.
- **Submit:** saves any waiting edit first; no confirmation. The issue then locks and closes, focus goes back to its row, the Overview chip ("n issues resolved of 3") updates, and the notice centre shows the §10.3 message: green and cleared after 6 s, or amber and kept after the last issue.
- **While locked:** the rows can be opened and read; every control is unavailable, and Submit gives "Adjudication process locked" on hover and keyboard focus.
- **Adjudicator Notes and Complete** were built in M10b ([§11.1](#111-as-built-m10b-2-dec-2026)); 10a was approved and merged on 2 Dec 2026.

**Differences from the prototype:**

- Submit stays focusable while unavailable and shows what is missing on hover **and** keyboard focus (the prototype disables it and uses a mouse-only `title`). Same rule as M9.
- The AI Reasoning popover also opens on keyboard focus (the prototype is hover only; WCAG 1.4.13).
- The draft is kept on the server, so edits survive a reload (the prototype loses them).
- The amber "All issues are decided" message stays until another message replaces it (the prototype removes it after 10 minutes).
- The pencil in the hint has a text alternative ("✎"); the prototype hides it from screen readers.
- Limits (**Proposed**; the prototype has none): determination text 4,000 characters, each added reasoning 2,000 characters. Your reasoning keeps the designed 2,000.

**New texts (wording to approve):**

- visible: "Saving…", "Saved", "Not saved." with "Retry"; the toasts "The decision changed elsewhere. The latest status is shown." and "The decision could not be saved. Your changes are still here — please try again."
- screen-reader names: "Your reasoning for {issue}", "Determination text for {issue}", "Submit {issue}: {subtype}, {decision}", and the row description ending "Adjudicator decision: {status}. AI reasoning: {text}"

## 11. Complete

*(Design §8; `DI-FR-CP-*`. Screenshots `26`, `26a`.)*

| Element / situation | Behaviour / message | Result |
|---|---|---|
| Adjudicator Notes | "Adjudicator Notes" "Optional" (`sticky-note`), placeholder "Add note…", counter "0 / 2000" | Added to Notes tagged Decision on Complete |
| Complete (`circle-check-big`) | Disabled while locked | — |
| No issue submitted | "No decisions yet. Submit each issue's decision before completing." (amber) | Nothing saved; the first issue opens |
| Some issues pending | "Issue names is/are still pending. Submit its/their decision before completing." (amber) | Nothing saved; the first pending issue opens |
| All submitted | "Are you sure you want to complete this decision?" | Cancel → nothing saved |
| Completed, no note | "Decision completed — Able: Allowed · Available: Cleared · Work Refusal: Cleared." (green) | The button shows "Completed"; controls locked; claim read-only on later visits |
| Completed, with note | "… Adjudicator note added to the claim." (green) | The note appears in the Notes widget tagged Decision |
| Open High flags | A warning in the confirmation (Should, `Q6`) | Does not block |

### 11.1 As built (M10b, 2 Dec 2026)

Built on `feature/m10b-complete` and compared side by side with the prototype at 1440, 1280 and 1024 px (screenshots `26`, `26a`; the notes panel, Complete, the confirmation's place and the completed footer within 4 px).

**What is built:**

- **Adjudicator Notes:** a labelled box (≤ 2,000 characters) with a live counter "n / 2000 characters", linked to the box. Unavailable while the decision is locked ("Adjudication process locked") or once completed ("Decision submitted"), on hover and keyboard focus.
- **Complete, too early (N14):** no issue submitted → "No decisions yet. Submit each issue's decision before completing."; some pending → "Able is still pending. Submit its decision before completing." / "Available, Work Refusal are still pending. Submit their decision before completing." (amber, in the notice centre). The first pending issue opens, scrolls into view and gets focus; nothing is saved.
- **Confirmation:** "Please confirm" · "Are you sure you want to complete this decision?" with Cancel / Confirm. With open High flags it adds "1 high-severity flag is still open." / "n high-severity flags are still open." (**Proposed** wording; `Q6` working answer: it never blocks).
- **Completed:** "Decision completed — Able: Denied · Available: Cleared · Work Refusal: Cleared." (green, 12 s, as in the prototype), plus " Adjudicator note added to the claim." when a note was given. The note appears once in the Notes widget tagged Decision; the box empties and its counter reads "0 / 2000 characters • Saved"; the button reads **Completed** (grey). Issue names are the short names (Able, Available, Work Refusal), as in the design.
- **One determination (N15):** one `Idempotency-Key` per confirmed attempt, reused if the same attempt is retried; Confirm is ignored while a request is in flight.
- **Read-only (N16; project owner decision, 2 Dec 2026):** a completed claim — right after Complete and on any later visit, e.g. from the Dashboard's Completed tab — has every decision control unavailable with "Decision submitted", no Resolve on flags and no note boxes (rail and issue Notes tabs). The rows are not faded and can still be opened and read.
- **Dashboard:** after Complete the claim shows under Completed and "Completed today" goes up (the queue queries are refreshed).
- **Errors:** 409 → "The decision changed elsewhere. The latest status is shown." and the claim, decision and reflection are fetched again; 422 → the draft is fetched again and the pending message shown; any other failure → "The decision could not be saved. Your changes are still here — please try again." with the note kept.

**Differences from the prototype:**

- The confirmation shows the full question, as every confirmation since M9 (the prototype shortens it to "Complete this decision?"), and the optional High-flag line (the prototype has none).
- The whole claim becomes read-only (project owner decision); in the prototype the rail note box still works after Complete (`26a`).
- Complete and the notes box stay focusable while unavailable and give their reason on hover and keyboard focus (the prototype disables them with a mouse-only `title`).
- The completed state comes from the server (`readOnly`), so it survives a reload (the prototype loses it).

**New texts (wording to approve):** the High-flag line; "Decision submitted" as a tooltip and description (prototype wording); "• Saved" on the counter (prototype wording).

## 12. Right rail

*(Design §7; `DI-FR-RL-*`. Screenshots `27`, `28`.)* Each widget collapses to its header (tooltip "Expand / Collapse <name>").

| Widget | Content and behaviour |
|---|---|
| Relevant Timeline (`history`) | "Key events collected for this claim"; dated events (date or range), one line each; an info icon shows "Collected: date time · source"; about five visible; **View more / View less** |
| Document List / Evidence Gap (`folder-check`) | "2 of 3 received · 1 gap"; table Description · Expected · Received · Relevance (✓ complete / ✕ not received); gap rows highlighted red with icon and text |
| Reflection Questions (`message-circle-question`) | Count badge; each question with origin (AI Generated / Adjudicator) and state (Sent / Answered); **Answered** badge: hover or select opens the answer popover (source, time, question, answer, uploaded documents, who answered), which stays open to select and copy and closes with ✕, Esc or a click outside; **Review Reflection Questions >** (expands Decision, scrolls to the step) is replaced by "How we proceeded · <value>" once the step is complete. Empty: "No reflection questions available · No AI or adjudicator questions to display." |
| Notes (`notebook-pen`) | Count; compose "Add a note on this claim…" (≤ 500 characters; Enter saves, Shift+Enter adds a line; **Save** disabled while empty); feed of every note on the page, newest first, tagged General / issue name / Decision, with time and author initials; read-only once saved. Empty: "No notes available · Add a note above, or from an issue's Notes tab or the Adjudicator Decision." |

"How we proceeded" values: Sent to claimant · Called claimant · Skipped questions · No reply by the deadline · No contact on call.

### 12.1 As built (M8a, 1 Dec 2026)

Checked against `claim-file-process-new.html` at 1440, 1280 and 1024 px. These all match within 4 px:

- the rail and each widget, its header and collapse button
- the timeline events, View more and the full list
- the evidence table and its gap row
- the question rows and the Review link
- the note box, Save, the empty state and a saved note

The question states (Sent, Answered and its popover, Called claimant, Skipped questions) only appear after the prototype's workflow, so they were checked against the design screenshots `15`, `17a` and `21a` and match. At 1250 px and below the rail sits under the claim in two columns, as in the prototype.

| Prototype | Built | Why |
|---|---|---|
| A long event's full text and its "Collected …" source only through the mouse `title` | The source shows on hover **and** keyboard focus of the info button (Esc closes); the full text shows on hover, and **View more** shows every event in full for keyboard users | WCAG 1.4.13, `DI-FR-RL-02` |
| "Collected: 08/09/2026 10:05" (24-hour) | "Collected: 08/09/2026 10:05 AM" | 12-hour time rule |
| Relevance ✓ / ✕ named only by a mouse tooltip | A hidden text label as well ("Complete" / "Not received") | WCAG 1.4.1 |
| The Answered badge is a span made to act as a button; the popover opens on hover and focus but focus never moves into it | A real button (`aria-expanded`) opening a labelled popover: hover or keyboard focus shows it; a click or Enter keeps it open and moves focus into it, so the answer can be selected and copied; ✕, Esc or a click outside closes it and focus returns to the badge | APG, WCAG 2.1.1 |
| Questions, answers, events and evidence typed into the page; notes lost on reload | From the API (PROVISIONAL, with PLACEHOLDER parts under G10); notes saved on the server and shared with the issue Notes tabs | `DI-FR-RL-08` |
| "Review Reflection Questions >" opens the step in Decision | Opens the "built in a later step (milestone M9)" note until M9 | Owner decision (later steps) |
| The note box hint "Enter to add · Shift+Enter for a new line" only as a mouse `title` | Also the box's description for screen readers | WCAG 1.3.1 |

**New texts (wording to approve):** the rail's landmark name "Claim details"; the hidden labels "Complete", "Not received" and "Added by <name>"; "Answered: view the answer" (the badge's name); the table and list names "Expected and received evidence", "Reflection questions", "Notes on this claim". All visible text is the prototype's.

**Sample-data notes:**

- The timeline keeps the prototype's August dates and "collected" times whole, because its sentences name those dates.
- The Evidence Gap widget says "2 of 3 received · 1 gap" while Claim Insights says "6 of 7 received · 1 missing". Both are the prototype's; the real data will agree.
- The reflection questions and answers per state come from the mock scenarios: `reflection-sent`, `reflection-received`, `reflection-handled` and `reflection-skipped`.

## 13. Claimant History drawer

*(Design §4h; `DI-FR-HI-*`. Wireframe `06-claimant-history.svg`; screenshots `29`–`30c`.)*

| # | Element | Behaviour |
|---|---|---|
| — | Header | "Claimant History" · "<Name> · Search and review previous claims" |
| 1 | Close | ✕, Esc or a click outside; focus returns to History |
| 2 | Reset filters | In the Search & Filter header; returns to the default view (current benefit year, its latest five weeks); greyed out at the default; does not change Sort by |
| 3 | Benefit year | Multi-select shown as "BYE: December 31, 2026"; the current year picked by default; removing a year drops its picked weeks |
| 4 | Week Ending | Checklist of the picked years' week-ending dates, newest first, no month labels; the latest five of the current year ticked by default; the field shows "08/01/2026 +4"; **Clear** unticks all. No year picked: "Choose a benefit year to list its week-ending dates." |
| 5 | Issue type | Multi-select; Any / All appears in the menu with two or more picked |
| 6 | Sub-issue | Always shown; lists only the sub-issues of the picked issue types, grouped; none picked: "Choose an issue type to list its sub-issues." |
| 7 | Decision | Allow · Deny · Not Applicable; a week matches when any issue has a picked decision; the other issues in the row are dimmed |
| 8 | Discrepancy | Contradictory statement · Date discrepancy · Employer vs claimant · Missing document · No discrepancy |
| 9 | Final Decision | Same as AI Recommendation · Subtype Changed · Decision Changed (`Q14`) |
| 10 | Adjudicator | Multi-select; "(you)" marks the signed-in adjudicator |
| 11 | Sort by | Newest first (default) · Oldest first · lowest / highest conversation quality · lowest / highest document quality |
| 12 | Results summary | e.g. "BYE: December 31, 2026 · 1 filter on · newest first"; no week or option counts; live-announced |
| 13 | Row | "Week Ending 07/18/2026 (BYE: 12/31/2026)"; issues line with sub-issue and decision on one line (More / Less); adjudicator and final decision with the gavel icon; discrepancy and appeal chips; conversation and document ratings |
| 15 | View | Opens that week in a new tab, read-only ([§14.2](#142-previous-claim-read-only-view)) |

Empty: "No weeks match these filters. Reset the filters to see every week." The prototype's "Important History" section is hidden (client request, 2026-10-08) and is not in Design v1.3.

### 13.1 As built (M8b, 1 Dec 2026)

Checked against `claim-file-process-new.html` at 1440, 1280 and 1024 px. These all match within 4 px:

- the drawer, its header, both cards, Reset filters and the chevron
- all eight fields, Sort by and the summary
- the rows and View
- the open Week Ending panel and its options
- the Decision "Deny" result

The default view lists the same five weeks with the same adjudicators, final decisions and ratings as the design screenshot `29`. The previous-week view's banner and page title match the prototype's `?previousClaim=` view exactly.

Data: a PLACEHOLDER (G9) built from the prototype sample, with its sample rules for decisions, ratings and adjudicators reproduced exactly. Filtering and sorting happen on the server (the mock for now).

| Prototype | Built | Why |
|---|---|---|
| Filters run in the page over every week | Sent to the API as query parameters; the claimant ID is never in the browser URL | `DI-FR-HI-16` |
| Dropdown options are buttons; Esc closes the dropdown **and** the drawer | A multi-select list (APG listbox: arrows, Home / End, Space or Enter to tick, Esc closes only the list and returns focus to the field) | APG, WCAG 2.1.1 |
| Row details (benefit-year range, issues, ratings) in mouse-only tooltips | The same facts are in the page for screen readers ("Adjudicator:", "Final decision:", "Conversation quality: 2 / 5 (Poor)", eligibility); the cut-off issue line opens with **More** | WCAG 1.4.13, 1.3.1 |
| More / Less named only by their text | "More: all issues for week ending 07/18/2026" / "Less: …" (the name starts with the visible word) | WCAG 2.5.3 |
| View adds `?previousClaim=07/18/2026` to the same page | `/claims/<that week's claim ID>/view` in a new tab, behind the switch (`Q15`); in mock mode the new tab asks to sign in first, then opens the week | `DI-FR-HI-14`, no dates or names in URLs |
| The previous-week view hides only the Decision area and notices | It also hides everything that saves: Resolve and every note box | Read-only |
| The hidden "Important History" section | Not built (client request, 8 Oct 2026; not in Design v1.3) | — |

**New texts (wording to approve):**

- the screen-reader names: "View week ending <date> (opens in a new tab, view only)", "More: all issues for week ending <date>", "Less: fewer issues for week ending <date>"
- the screen-reader labels "Previous weeks", "Eligible" / "Not eligible", "Adjudicator:", "Final decision:", "Previous appeal:" and "<Conversation / Documents> quality: n / 5 (<word>)"

All visible text is the prototype's.

**Sample-data notes:**

- The weeks keep the prototype's 2022–2026 dates.
- Benefit years are calendar years (prototype comment of 16 Oct 2026).
- The final decision vs the AI (`Q14`) and the star ratings (`Q24`) are sample values.

## 14. Document viewer and previous-claim view

### 14.1 Document viewer (new)

*(Spec §4.3.7; `DI-FR-DV-*`. No prototype design exists — layout proposed from the prototype tokens and built at M8c, to approve at the review: [§14.3](#143-document-viewer-as-built-m8c-2-dec-2026).)*

- **Opening:** a modal opened from any View button. The header shows the file name, type, size and received date.
- **PDFs:** page navigation (buttons and ← →), zoom and fit-to-width.
- **Images:** inline, with zoom.
- **Transcript:** shown as formatted text.
- **Closing:** Esc closes, and focus returns to the View button.
- **Download:** view only, no download (`Q16`).

### 14.2 Previous-claim read-only view

*(`DI-FR-HI-14`, Should, `Q15`.)*

- Route `/claims/:claimId/view`, opened in a new tab.
- Banner: "Previous claim · Week ending … · View only. Close this tab to return to the current adjudication."
- The Decision section and the notices are hidden.
- Prototype: `?previousClaim=` on the same page (**Prototype only**).

### 14.3 Document viewer as built (M8c, 2 Dec 2026)

**Proposed look, to approve at the M8c review.** There is no prototype or design screen to compare against. The look reuses the prototype's own parts: the drawer header of the trace and history drawers, the round icon buttons, the pill buttons and the slate palette. It was reviewed in screenshots at 1440, 1280 and 1024 px.

**Layout:**

- A centred dialog, 960 px wide (on narrower windows, the window width minus 48 px) and the window height minus 48 px.
- **Header:** a round icon for the type, the **file name**, the line "PDF · 1.8 MB · Received 11/30/2026", and ✕.
- **Toolbar** (PDFs and images): ‹ **Page 1 of 2** › (PDFs only), then − **100%** + and **Fit to width** on the right.
- **Canvas:** light slate; the page is a white sheet with a soft shadow; the canvas scrolls.

| Document | What it shows |
|---|---|
| PDF | The page drawn in the app (pdf.js), with selectable text. Links inside a PDF are not active |
| Image | The image itself. Its text alternative is the file name and type, e.g. "Work Search Record.png (Image)" |
| Transcript | The claim conversation as a list: who spoke (ClaimInsights Assistant or the claimant), when, and what was said. It comes from the same conversation the Overview shows, so it always matches. No page or zoom controls |
| Any other file type | "This file can't be shown here." |

**Behaviour:**

- **Zoom:** 100 % is the document's own size. Zoom runs from 50 % to 300 % in 25 % steps. **Fit to width** fits the page to the canvas and shows the resulting percentage; zooming from there steps from that size and leaves Fit to width.
- **Keys** (anywhere in the viewer): ← / → change page; + / − zoom.
- **Closing:** Esc, ✕ or a click outside; focus returns to the View button.
- **Unavailable buttons** (Previous on page 1, Next on the last page, the zoom limits) stay focusable and are marked unavailable (`aria-disabled`), so keyboard focus never drops out of the viewer.
- **States:** "Loading document…"; the shared error panel with Retry if the file can't be fetched (scenario `document-error`); "This file can't be shown here." if a PDF can't be read.

**Security** (`DI-FR-DV-05`):

- The file is fetched with the sign-in token and shown from a temporary in-memory address (`blob:`). The address is deleted, and the file dropped from memory, when the viewer closes.
- pdf.js is served from the app (no CDN) and loads only when a PDF is first opened. Its "eval" and form scripting (XFA) are off ([04 §4.4](04-technical-architecture.md#44-versions)).

**No download** (`DI-FR-DV-06`, `Q16`): there is no download or print button. A web page cannot block the browser's own "Save image as…" on an image, or printing the page from the browser menu. Noted for `Q16`; anything stronger (for example a watermark) would be a server-side measure.

**New texts (wording to approve):**

- visible: "Page 1 of 2", "100%", "Fit to width", "{type} · {size} · Received {date}", the types "PDF" / "Image" / "Transcript" / "File", "Loading document…", "This file can't be shown here."
- screen-reader names: "Close document", "Previous page", "Next page", "Zoom out", "Zoom in", "Document controls" (the toolbar), "Page 1" (the page), "Conversation transcript" (the list) and the image text "<file name> (<type>)"

**Sample files:** PLACEHOLDER and fictional. Small PDFs are built in the mock from the prototype's own sample sentences (the document extracts of the Analysis sample). The Hospital Discharge Summary has two pages, so page navigation can be tried. The Work Search Record is drawn as a simple form image.

## 15. Prototype-only behaviour and its replacement

| Prototype behaviour | Location | Replacement |
|---|---|---|
| Demo accounts panel | `login.html` | Not built (`DI-FR-LG-08` withdrawn) |
| Login redirects any other account to the claimant `claims.html` | `js/prototype-new.js` | Role check → access-denied screen |
| "ClaimInsights" / CI brand on login and Dashboard | `login.html`, `adjudicator-dashboard.html` | "DecisionInsights" everywhere (`Q2`, answered) |
| "Test: Simulate claimant response" | Claim file top bar | Removed; replies arrive from the server |
| Reflection link through `localStorage` (`ci_reflection_request`) and `storage` events | `js/reflection-channel.js` | Shared reflection API, polling (`DI-FR-RQ-22`) |
| Browser timers for the deadline and call window (`RQ_EXPIRY_MS`, `businessDaysDeadline`) | `js/prototype-new.js` | Server `deadlineAt`, `callWindowEndsAt`, status |
| "Choose how to proceed" menu and an unconfirmed "Proceed without Reflection Questions" button | Claim file | Header buttons; only Skip with confirmation ships (`Q29`, answered) |
| Status pill + three notices in the top bar | Claim file | One notice-centre message |
| Static readiness (`READINESS_INPUTS`), flags (`CLAIM_FLAGS`), history (`CLAIM_HISTORY`), follow-up pool | `js/prototype-new.js` | API data |
| `window.decisionLog`, `window.savedDecision` (console only) | `js/prototype-new.js` | Server draft, submit and determination; backend audit |
| Pins, notes, decisions and flag resolutions in page memory | All | Saved on the server |
| Document View buttons with no action | Claim file | Document viewer ([§14.3](#143-document-viewer-as-built-m8c-2-dec-2026)) |
| "0%" confidence for a missing score | — | "--" |
| Contradictory sample data ([02 §9.3](02-prd.md#93-sample-data-inconsistencies-in-the-prototype)) | Claim file, Dashboard | API data; consistent fictional fixtures |
| Pico CSS, `lucide@latest` (unpkg), Google Fonts, inline styles | All pages | Bundled Tailwind tokens, `lucide-react`, local Manrope |
| `claim-file-process-history.html` (Allow / Deny / Clear buttons, Claim History side panel, call expiry date and time fields) | Variant | Out of scope (PRD §4.3) |

## 16. Responsive behaviour

*(`DI-UI-08`, PRD §9 `DI-NFR-05`.)*

| Width | Behaviour |
|---|---|
| 1440 px | Design width: sidebar + main column + right rail |
| 1280 px | Same layout (lower limit for the side-by-side rail) |
| < 1280 px (down to 1024 px) | The right rail stacks under the main column |
| < 1024 px | Not a target (staff desktops). WCAG 1.4.10 reflow at 320 CSS px is a **documented exception** (`Q28`, answered), pending the accessibility lead's acceptance |

The sidebar collapses to icons at any width by the user's choice. The prototype contains further breakpoints (640–1250 px) for narrower screens; those narrower layouts are **not** carried forward (`Q28`, answered 30 Nov 2026).

## 17. Accessibility notes per screen

*(W3C WCAG 2.2 AA. Mapping IDs: [11 §3](11-compliance-requirements-mapping.md#3-w3c--accessibility-wcag-22-level-aa).)*

### 17.1 All screens

- **Structure:** landmarks (`nav`, `main`, `aside` for the rail, `header`), one `h1` (the claimant name, or the page title), ordered headings (`CMP-A11Y-01`).
- **Keyboard:** every control is operable by keyboard; the focus ring is visible and **not obscured** by the sticky top bar, the rail or a drawer (`CMP-A11Y-02`, `-03`).
- **Hover content:** every hover detail is also available on focus, and is dismissible and hoverable (`CMP-A11Y-13`):
  - the AI Recommendation pill
  - the AI Reasoning badge
  - the readiness breakdown
  - the Answered popover
  - the notice-centre full text
  - issue full names
  - timeline info icons
- **Colour:** status is never shown by colour alone (`CMP-A11Y-14`). This covers severity, confidence, gaps, open-flag counts, NEW, decision status and the faded locked rows, which must keep readable contrast (`CMP-A11Y-08`).
- **Live regions** (`CMP-A11Y-04`):
  - the notice centre
  - Saving… / Saved
  - the reflection countdown, at sensible intervals
  - View Responses NEW
  - the history results summary
  - Submit and Complete outcomes
- **Text alternatives:** meters use `role="meter"`; stars, highlights and icons have text alternatives (`CMP-A11Y-17`).
- **Time limits:** the idle timeout warns and can be extended (`CMP-A11Y-16`).

### 17.2 Per screen

| Screen | Notes |
|---|---|
| Sign in | Labels and `autocomplete`; errors announced; Show password has a name and state; accessible authentication (paste allowed, no cognitive test) (`CMP-A11Y-05`, `-07`) |
| Dashboard | `role="tablist"` for status tabs; `aria-sort` on headers; rows operable with Enter / Space; pin `aria-pressed`; date filters labelled; drawer focus management (`CMP-A11Y-18`, `-20`) |
| Overview | Tabs with ✕ named; stars and readiness have text equivalents; Resolve popover focus moves in and returns; the severity tag has text |
| Eligibility / Analysis | Pills with tooltips on focus; evidence chips and fact / policy links are buttons with names; trace selection announced; `<mark>` highlights plus text flags |
| Reflection Questions | Header buttons `aria-pressed`; chevron `aria-expanded`; disabled buttons expose their hint (e.g. via `aria-describedby`); countdown announced sparingly |
| Decision | Accept cards are real checkboxes with names; the edit button is named "Change the subtype (AI: …)"; required reasoning errors announced; lock reason exposed on disabled controls |
| Claimant History | Multi-selects follow the APG listbox pattern; the results summary is live; View opens a new tab (announced) |
| Document viewer | Modal dialog; page navigation keyboard-operable; image alternative = document name and type |

### 17.3 Items recorded but not added

These would change the approved design and need approval first:

| Item | Reason | Reference |
|---|---|---|
| Reflow below 1024 px (WCAG 1.4.10 at 320 CSS px) | The design targets 1024 px+ desktops. **Decided:** not added; documented exception pending the accessibility lead's acceptance | `Q28` (answered) |
| A visible system-use notification on sign-in | A possible FedRAMP AC-8 need | `Q35` |
| Visual designs for skeleton, error, offline, idle and access-denied states | Required, but not designed | [§2.8](#28-cross-cutting-states) |
| ~~Demo accounts panel text at 8–10 px~~ | **Closed:** the panel is not built (project owner, 1 Dec 2026) | [§3.4](#34-as-built-m3-1-dec-2026) |
| Grey text contrast: the `--muted` token (#748197) on white or the light surfaces is 3.6–3.9:1, under the 4.5:1 WCAG 1.4.3 minimum for small text (Dashboard card details, inactive tabs, table headings, masked SSN, results count, drawer labels) | Kept for parity; the Dashboard axe test fails on any other contrast problem. **Needs a decision:** darken `--muted` (affects every screen) or accept | [§4.5](#45-as-built-m4-1-dec-2026), `CMP-A11Y-*` |
| More prototype colours under the 4.5:1 contrast minimum on the claim file: the Week Ending / Filed On labels (#94a3b8 on white, about 2.6:1) and the MEDIUM severity tag (#d97706 on white, about 3.2:1) | Kept for parity; the claim-file axe test fails on any other contrast problem. **Needs a decision** with the grey-text finding above | [§6.7](#67-as-built-m5a-1-dec-2026), `CMP-A11Y-*` |
| Overview Conversation: the "Available For Work" chip text (#059669 on white, about 3.8:1); and answers dimmed by an issue chip (40 % opacity) fall below the contrast minimum | Kept for parity — dimming is the requirement (`DI-FR-OV-12`). The axe tests skip dimmed answers and fail on any other problem. **Needs a decision:** a darker green, and dimming that keeps 4.5:1 (for example a lighter background instead of opacity) | [§6.8](#68-as-built-m5b-1-dec-2026), `CMP-A11Y-*` |
| Eligibility: the Able row recommends Deny while its Conclusion says "No disqualifying condition identified" (prototype sample data) | Kept word for word. **Needs confirmation** that the real InsightPackage keeps the row and the conclusion consistent | [§7.3](#73-as-built-m6-1-dec-2026), `DI-FR-EL-11` |
| Trace drawer: when a step is selected, the other steps are dimmed to 45 % opacity and fall below the contrast minimum | Kept for parity, as the Overview dimming. The axe tests skip dimmed steps and fail on any other problem. **Needs a decision** with the Overview dimming finding above | [§8.3](#83-as-built-m7-1-dec-2026), `CMP-A11Y-*` |
| Right rail: after "Skip Questions" the questions stay listed at 55 % opacity, and the note times use #94a3b8; both fall below the contrast minimum | Kept for parity; axe skips the faded questions, and #94a3b8 is already a known colour. **Needs a decision** with the dimming findings above | [§12.1](#121-as-built-m8a-1-dec-2026), `CMP-A11Y-*` |
| Claimant History: with a Decision filter on, the row's other issues are dimmed to 35 % opacity, below the contrast minimum; the greyed-out Reset filters and the group headings use #94a3b8 | Kept for parity; axe skips the dimmed issues, and #94a3b8 is a known colour. **Needs a decision** with the dimming findings above | [§13.1](#131-as-built-m8b-1-dec-2026), `CMP-A11Y-*` |
| Decision: while the decision is locked, the issue rows, Adjudicator Notes and Complete are faded to 55 % opacity and fall below the contrast minimum. The rows can still be opened and read | Kept for parity — the fade shows the lock (`DI-FR-SH-07`). The axe tests skip the faded area (`data-locked-fade`) and fail on any other problem. **Needs a decision** with the accessibility lead: fade less, or keep the text at full contrast and mark the lock another way | [§9.6](#96-as-built-m9a-2-dec-2026) |
| Reflection Questions, Call Claimant: the "Call attempt 1 of 2" chip text (#64748b on #f1f5f9) is about 4.3:1, under the 4.5:1 minimum. The red chip at the limit passes (about 5.9:1) | Kept for parity; the axe tests skip only this colour pair and fail on any other problem. **Needs a decision** with the grey-text finding above (for example a darker grey) | [§9.7](#97-as-built-m9b-2-dec-2026) |
| At 1024 px with the sidebar open, the search row and the Action column are cut off at the right (the same in the prototype) | Kept for parity; the table scrolls sideways. Fits with the sidebar collapsed | [§4.5](#45-as-built-m4-1-dec-2026), `DI-UI-08` |
| With the longer "DecisionInsights" name, the DI mark narrows, and at 1100 px and below shrinks to a sliver (the same on the prototype claim file page) | Kept for parity; a smaller name or no shrink would change the design | [§4.5](#45-as-built-m4-1-dec-2026), `Q2` |
