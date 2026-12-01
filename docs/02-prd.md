# 02 — Product Requirements (PRD)

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | Product requirements in Markdown, cross-checked against the approved prototype and the Claim File Design Document v1.3 |
| **Version** | 0.3 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft from PRD v0.1, with the compliance scope set to FedRAMP + W3C (project owner decision, 30 Nov 2026) · 0.2 (30 Nov 2026): recorded the owner's answers to `Q2` (name), `Q28` (reflow exception) and `Q29` (Skip with confirmation only); working assumptions A10 (`Q1`) and A11 (`Q30`) referenced · 0.3 (1 Dec 2026): `DI-FR-LG-08` withdrawn — no Demo accounts panel in any build (project owner, M3 review) |
| **Date** | 30 November 2026 |
| **Status** | Draft for review |
| **Based on** | DecisionInsights PRD v0.1 (20 Nov 2026, `docs/existing-docs/prd/DecisionInsights-PRD.pdf`), Claim File Design Document v1.3, approved prototype |
| **Related documents** | [01 Overview](01-project-overview.md) · [03 UI Workflow](03-ui-workflow.md) · [09 Testing Strategy](09-testing-strategy.md) · [11 Compliance Mapping](11-compliance-requirements-mapping.md) |

> **In plain words**
>
> This document lists **what the product must do**, screen by screen. Each requirement has an ID (for example `DI-FR-RQ-08`), so designers, developers and testers all refer to the same thing.
>
> The IDs and wording come from the DecisionInsights PRD v0.1; **nothing here is new**. Where we found a difference between the PRD, the design and the prototype, it is listed in Section 9 rather than decided here.
>
> **What to review:** that the requirements match what you expect the product to do, and the priority of each.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only (defined in [01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

**Priority (MoSCoW):** **M** must · **S** should · **C** could · **W** won't this phase.

**Rule (PRD §6):** every requirement must match the prototype's and the design documents' behaviour and wording exactly, unless stated otherwise. All copy lives in i18n resource files. Sample values (names, dates, percentages) are illustrative; the React app takes every value from the API.

Requirements in Section 4 are **Confirmed** (PRD §6) unless marked otherwise. Exact wording, buttons and states per screen are in [03](03-ui-workflow.md).

---

## 1. Goals and success metrics

*(PRD §2 — Confirmed; targets `TBD` per `Q19`.)*

| # | Goal | Metric | Target |
|---|---|---|---|
| G1 | Decide flagged weeks faster | Median time from opening a claim file to Complete | TBD with NHES (`Q19`) |
| G2 | Meet federal timeliness | Share of first-level nonmonetary determinations issued within 21 days of issue detection (DOL UI Performs) | ≥ 80% (federal acceptable level of performance) |
| G3 | Keep determination quality high | Nonmonetary determination quality review pass rate (DOL UI Performs) | ≥ 75% |
| G4 | Gather facts first time | Share of claims decided without reflection questions (Skip Questions) | Tracked; target TBD |
| G5 | Get answers back quickly | Share of reflection questions answered before the deadline | TBD |
| G6 | Keep humans in control | Override rate (sub type or decision changed) per issue type | **Tracked, never targeted**: a target would pressure staff to agree with the AI |
| G7 | Be usable by everyone | Critical and serious accessibility defects at release (**WCAG 2.2 AA**, see §7.1) | 0 |
| G8 | Be reliable | Availability during business hours | 99.9% (proposed) |

## 2. Scope summary

See [01 §5](01-project-overview.md#5-scope).

- **In scope:**
  - sign in
  - the Claim File (screens 02–09)
  - the document viewer
  - the Dashboard as a DEV page
- **Out of scope:**
  - the claimant app
  - supervisor tools
  - backend services
  - the `claim-file-process-history.html` variant
  - prototype-only controls

## 3. User journey

*(PRD §5, Design §2 — Confirmed. Full screen detail: [03 §1](03-ui-workflow.md#1-journey-map).)*

| Step | Where | Adjudicator actions | Moves on when |
|---|---|---|---|
| 0 | Dashboard (DEV) | Finds the claim (search, filters, tabs, sort); opens it with Claim Adjudication, Review claim or ↗ | The claim file is open |
| 1 | Overview | Reads Claim Insights, the conversation, documents and timeline; resolves the Attention Required flags | Ready to check the issues |
| 2 | Eligibility Recommendation | Opens each issue; reviews Facts, Conversation, Documents, Analysis (with Full trace) and Conclusion; adds issue notes | All issues reviewed |
| 3 | Reflection Questions (top of Decision) | Send to Claimant, Call Claimant or Skip Questions | The step is complete (lock table §4.7) |
| 4 | Decision, one issue at a time | Accepts the AI sub type and decision, or changes either with the edit icon and writes their own reasoning; edits the determination text; Submit issue | Every issue submitted |
| 5 | Complete | Adds an optional note; Complete; confirms | Decision completed |
| any | History | Filters past weeks; opens a previous week read-only | — |

**Reading is never blocked.** While adjudication is locked, every section, tab, drawer and issue can still be opened and read; only the decision controls are disabled.

## 4. Functional requirements

### 4.1 Shared shell (all adjudicator screens)

*(PRD §6.1.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-SH-01 | Sidebar: DecisionInsights brand with collapse toggle, Dashboard link, adjudicator profile (initials, name, role) and Sign Out | M | Collapsed state remembered per browser (`localStorage`, non-sensitive); active item `aria-current="page"`; name and role from `GET /me` |
| DI-FR-SH-02 | Claim header: Back arrow to the Dashboard, claimant name, Week Ending and Filed On (MM/DD/YYYY) | M | Back is a keyboard-operable link with an accessible name |
| DI-FR-SH-03 | History button opens the Claimant History drawer | M | Highlighted while the drawer is open; `aria-expanded` reflects state |
| DI-FR-SH-04 | Notice centre, right of the top bar, shows one message at a time, in priority order: Submit / Complete message → adjudication lock reason → last reflection-question action | M | Full text on hover and focus; messages can be closed with ✕; announced through a polite live region (`role="status"`); green / amber colour always paired with text |
| DI-FR-SH-05 | Confirmation popovers open at the button that asked: eyebrow "PLEASE CONFIRM" (or "THIS CAN'T BE UNDONE" in red), one question, Cancel / Confirm | M | Focus moves into the popover; Esc, Cancel or a click outside cancels; focus returns to the trigger; texts per [03 §2.6](03-ui-workflow.md#26-confirmation-popovers) |
| DI-FR-SH-06 | Drawers (claim drawer, trace drawer, Claimant History) slide in from the right | M | Focus trapped; ✕, Esc or a click outside closes; the page behind does not scroll; focus returns to the trigger |
| DI-FR-SH-07 | Adjudication lock: while locked, issue decisions, reasoning, determination text, decision notes, Submit and Complete are disabled with the tooltip "Adjudication process locked" | M | Lock derived from server state on every load (never stored in the browser); sections, tabs and issues remain readable |
| DI-FR-SH-08 | Skeleton loading states for every area that loads data | M | Shaped like the final content ([04 §7.2](04-technical-architecture.md#72-loading-empty-and-error-states)); no blank areas or layout shift |
| DI-FR-SH-09 | Per-panel error states with Retry and the request ID | M | One failed panel never blocks the page; 401 → refresh flow; 403 / 404 → access-denied / not-found screen; 409 → refetch and explain; 5xx → toast + retry |
| DI-FR-SH-10 | Offline banner when the connection drops | S | Write controls disabled while offline; queries refetch on reconnect; unsaved text kept |
| DI-FR-SH-11 | Product name "DecisionInsights" on every adjudicator screen | M | The prototype dashboard's "ClaimInsights" brand is a prototype defect; the name is "DecisionInsights" (`Q2`, answered 30 Nov 2026) |

### 4.2 Sign in (`/login`)

*(PRD §6.2.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-LG-01 | Sign-in screen with the same card, fields, show / hide password and Sign in button as the prototype `login.html` | M | Pixel parity with the prototype sign-in card; email `autocomplete="username"`, password `autocomplete="current-password"` |
| DI-FR-LG-02 | JWT login against the Python API (`POST /auth/login`) | M | Access token in memory only; refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie; user sent to `returnTo` or `/dashboard` |
| DI-FR-LG-03 | Role check: only users with the adjudicator role reach the workspace | M | Other roles see the access-denied screen with Sign Out; the API enforces the role on every call |
| DI-FR-LG-04 | Errors: 401 → "email or password is incorrect"; 423 / 429 → retry hint; network → toast | M | Inline error announced to screen readers |
| DI-FR-LG-05 | Idle timeout: warning dialog after 15 minutes of inactivity with Stay signed in; signs out if ignored | M | Countdown announced; unsaved text saved as a draft where possible before sign-out |
| DI-FR-LG-06 | Sign Out clears the query cache, the auth header and per-claim local state, calls `POST /auth/logout`, returns to `/login` | M | The Back button after sign-out shows no claim data |
| DI-FR-LG-07 | SSO-ready: screens and route guards do not depend on the login form, so agency OIDC (Authorization Code + PKCE) can replace it at MVP | S | Auth isolated in one provider module |
| DI-FR-LG-08 | ~~Demo accounts panel~~ | W | **Withdrawn in v0.3** — not built in any build (project owner, 1 Dec 2026; [01 §10.4](01-project-overview.md#104-decisions-log)). *Was:* rendered only when `VITE_APP_ENV=development` |

### 4.3 Adjudicator Dashboard — DEV (`/dashboard`)

*(PRD §6.3; Design D1.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-DB-01 | Header: "Adjudicator Workspace", the adjudicator's name and role, "N claims awaiting review" | M | From `GET /me` and `GET /queue/summary` |
| DI-FR-DB-02 | Summary cards: My queue ("n claims assigned"), Due today ("n high priority"), In progress ("Avg. age n days"), Completed today ("Last at h:mm AM") | M | Read-only; skeleton cards while loading; refresh every 60 s and on window focus |
| DI-FR-DB-03 | Search: three boxes — "Search claim ID", "Search claimant", "Priority, status, issue, employer…" — each with a clear ✕ | M | Text applies 300 ms after typing stops, or on Search; the claimant name is never written to the URL |
| DI-FR-DB-04 | Filters toggle opens the panel: Priority (Any priority / High / Medium / Low), Due date from–to, Filed date from–to (default last 30 days) | M | Native date inputs; applied with Search; any change returns to page 1 |
| DI-FR-DB-05 | Clear all resets every search box and filter and restores the 30-day filed range | M | — |
| DI-FR-DB-06 | Status tabs with counts: All Claims, New, In Progress, Completed, Pinned Claims; label "Claims from last n days" | M | `role="tablist"`; counts from the API for the current filters |
| DI-FR-DB-07 | Claims table: Pin, Claimant (initials avatar, name, masked SSN `XXX-XX-1234`), Claim ID, Priority (dot + label), Status pill, Due ("Today" highlighted, "Tomorrow", date), AI confidence (% + bar), Action (↗) | M | Only the last four SSN digits ever reach the browser; confidence "--" when null |
| DI-FR-DB-08 | Sortable columns: Claimant, Claim ID, Priority, Status, Due, AI confidence; select again to reverse | M | Server-side sort; `aria-sort` updated; the arrow shows the direction; Due sorts Today, Tomorrow, then by date |
| DI-FR-DB-09 | Pin toggles the claim into Pinned Claims | M | `aria-pressed`; optimistic with rollback; saved per adjudicator on the server (the prototype loses pins on reload) |
| DI-FR-DB-10 | Row (click, Enter or Space) opens the claim drawer: Claim overview (Issue, Benefit week, Claim amount, Employer, Filed with On time / Late, Due with time), AI assessment (Confidence score + bar, document count, latest evidence note), Review claim | M | Uses the row already loaded (no extra call); closes if the row leaves the page; empty agency fields hidden |
| DI-FR-DB-11 | Claim Adjudication (Assigned claims header), Review claim and ↗ open `/claims/:claimId` | M | Claim Adjudication opens the next claim in the adjudicator's queue (`Q1`; until answered, the first not-completed claim — A10) |
| DI-FR-DB-12 | Pagination: "Showing 1–5 of N claims", Previous / page numbers / Next, 5 claims per page | M | The previous page stays visible while the next loads |
| DI-FR-DB-13 | Empty states: Pinned — "No claims here yet · Pin a claim from another tab to keep it close at hand."; no match — "No claims to show" | M | — |
| DI-FR-DB-14 | Tab, filters (except claimant name), sort and page held in the URL query | S | Refresh, Back and shared links keep the view |

### 4.4 Claim File — Overview

*(PRD §6.4; Design §4b, §5a.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-OV-01 | Section header "Overview · AI generated summary of the claim" with Conversation, Documents (n) and Conclusion tabs, and Collapse | M | Tabs hidden while collapsed; expanding always returns to the summary; open on loading |
| DI-FR-OV-02 | A tab replaces the summary; a round ✕ closes the tab and returns to the summary | M | `role="tablist"`; ✕ has an accessible name |
| DI-FR-OV-03 | Claim Insights "Key facts collected for this claim": Reported circumstance (chip), Conversation quality and Document quality (stars out of 5 with label; conversation also shows critical facts and unresolved count), Current status, Documents received ("n of m received · k missing"), Reflection questions status | M | Star ratings have a text alternative ("4 out of 5, Good"); quality source per `Q24` |
| DI-FR-OV-04 | Current status chip "n issues resolved of m": grey at none, amber while some are decided, green when all are | M | Counts submitted issues; text always present |
| DI-FR-OV-05 | Adjudication Readiness bar with an (i) button; hover or focus opens the readiness breakdown popover below the bar: Facts, Documents and Questions per issue, each issue's readiness and the overall figure | M | `role="meter"` with value attributes; each issue = average of facts established, related documents received and questions answered (100% when none); overall = average of the issues; formula confirmed by `Q4` |
| DI-FR-OV-06 | Attention Required "Review each flag, then select Resolve" with the open flag count (red while any are open, green at zero) | M | Count shows open flags only |
| DI-FR-OV-07 | Flags sorted High → Medium → Low, with the severity tag right after the flag name; done flags move to the bottom | M | Severity shown by text and icon, not colour alone |
| DI-FR-OV-08 | Resolve opens the Resolve popover under the button: flag name and description, optional Resolution Note (≤ 200 characters, counter), No resolution needed, Cancel / Resolve | M | The row reads "Resolving…" while open; Ctrl+Enter resolves; No resolution needed disables the note and the button reads "Mark no resolution needed" |
| DI-FR-OV-09 | Cancel / Esc / click outside closes the popover and leaves the flag open; asks "Are you sure you want to cancel? Everything you entered will be cleared." first when anything was entered | M | — |
| DI-FR-OV-10 | Done flags: green "Resolved", or title struck out with grey "No action needed"; cannot be reopened | M | Saved with `POST /claims/{id}/flags/{flagId}/resolve`; optimistic with rollback; open count drops |
| DI-FR-OV-11 | Conversation tab: the full time-stamped conversation; under each claimant answer, the facts found in it, one line per fact with its issue and supporting documents; supporting words highlighted | M | Fact lines open by default; Collapse all / Expand all; text rendered as text, never HTML |
| DI-FR-OV-12 | Issue filter chips (All, Able To Work, Available For Work, Work Refusal) show one issue's facts and dim unrelated answers | M | `aria-pressed`; selecting the active chip again shows all |
| DI-FR-OV-13 | Documents tab: every document with type icon, name, date and size (or "Transcript"), and View | M | View opens the document viewer (§4.12) |
| DI-FR-OV-14 | Conclusion tab: Overall Conclusion and Review Claim Summary paragraphs | M | — |
| DI-FR-OV-15 | Skeletons for the Claim Insights list, readiness bar, flags and conversation | M | — |

### 4.5 Claim File — Eligibility Recommendation

*(PRD §6.5; Design §4c, §5b.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-EL-01 | Section "Eligibility Recommendation · Review per-issue evidence before determination" with Collapse; open on loading, every issue closed | M | — |
| DI-FR-EL-02 | Issue row: short name with icon (Able, Available, Work Refusal; full name on hover), "Claimant Answer:" pill (Yes / No), one "AI Recommendation:" pill (decision · sub type · confidence), Show More / Show Less | M | The two pills start at the same place on every row; `aria-expanded` on the toggle |
| DI-FR-EL-03 | The sub-issue and recommendation rule (below) applies identically in Eligibility rows, the issue Conclusion and the Decision rows | M | Unit-tested against all four combinations |
| DI-FR-EL-04 | Hovering or focusing the AI Recommendation pill shows all three values, e.g. "AI recommendation: Deny · Sub type: Illness or Injury · AI confidence: 98%" | M | Tooltip reachable by keyboard and dismissible with Esc (WCAG 1.4.13) |
| DI-FR-EL-05 | On a narrow card the label shortens to "AI:" and a long sub type is shortened with "…", keeping decision and confidence visible | M | Full text still available in the tooltip and to screen readers |
| DI-FR-EL-06 | Confidence as a whole percent; "--" when null (never "0%"); colours green ≥ 80%, amber 60–79%, red < 60% | M | Colour paired with the number |
| DI-FR-EL-07 | Tabs: Facts (default), Conversation, Documents, Analysis (§4.6), Conclusion, Notes | M | `role="tablist"`; active tab remembered per issue while the page is open |
| DI-FR-EL-08 | Facts table: ClaimInsights question, Claimant Answer, Remark (`ESTABLISHED`, `NOT_PROVIDED`, …), Evidence, Confidence (centred) | M | A missing value shows "-" |
| DI-FR-EL-09 | Conversation: only the answers relevant to this issue, with their facts | M | — |
| DI-FR-EL-10 | Documents: the documents linked to this issue, with View | M | — |
| DI-FR-EL-11 | Conclusion: Subtype, Summary (headline + text), Reason, Key Findings (title — evidence) | M | — |
| DI-FR-EL-12 | Notes tab: "Add a note for Issue…" with Save Note; this issue's notes with author and time; empty "No notes for this issue" | M | A saved note also appears in the rail Notes widget, tagged with the issue name; optimistic |
| DI-FR-EL-13 | Skeleton issue rows while loading | M | — |

**Sub-issue and recommendation rule** (Able To Work, Available For Work, Work Refusal):

| Claimant answer | AI finding | Sub type | Recommendation |
|---|---|---|---|
| Yes | Yes | No issue | — |
| No | No | No issue | — |
| Yes | No | Shown | Allow / Deny |
| No | Yes | Shown | Allow / Deny |

When the InsightPackage reports `basis: INSUFFICIENT_BASIS`, the pill shows "No recommendation — insufficient basis" and no Allow / Deny is suggested (Spec §5.7).

### 4.6 Eligibility — Analysis tab and trace drawer

*(PRD §6.6; Design §4d; prototype `ai-analysis-lab.html` and `js/ai-analysis-brief.js`.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-AN-01 | Summary chips: AI confidence, facts established (e.g. "4/7 facts established"), findings and policies cited | M | "--" when not available |
| DI-FR-AN-02 | Facts table with count: ID, fact, finding, status, evidence, policy, confidence | M | — |
| DI-FR-AN-03 | Status Established / Partial / Disputed / Missing; partial and disputed facts carry a short note, e.g. "Claimant also said 'entire week'" | M | Status shown by text label, not colour alone |
| DI-FR-AN-04 | Fact ID link (e.g. A1) opens that fact in the drawer: what the claimant said, the documents, the policy | M | — |
| DI-FR-AN-05 | Evidence chips (Conversation, Discharge, Dr. note, Work search, Schedule, Employer) open the exact source text; "None" when nothing supports the fact | M | Chips are buttons with accessible names |
| DI-FR-AN-06 | Policy link (e.g. POL-AB-002) opens the policy clause with the relied-on text highlighted | M | Policy text from the API (`Q11`) |
| DI-FR-AN-07 | Findings and Evidence table: each finding with related facts, applicable policy, confidence and Full trace | M | — |
| DI-FR-AN-08 | Trace drawer — Summary: confidence, policy and evidence chips, AI Reasoning in plain language, View policy in context | M | Nothing inside the drawer opens another page |
| DI-FR-AN-09 | ◎ chips jump to that step in the trace path and keep it selected; other steps dim; Selected ✕, the chip again, any fact tab or Esc clears it | M | Selection announced; focus moves to the step |
| DI-FR-AN-10 | Trace path: Related facts tabs (lead fact first) switch the trace in place; each trace runs Fact → Conversation (verbatim) → Evidence (document extract) → Policy clause | M | — |
| DI-FR-AN-11 | Relied-on words highlighted; contradicting evidence and documents dated outside the claim period flagged in red; missing documents show "not on file" | M | Flags carry a text label as well as colour; highlights use `<mark>` |
| DI-FR-AN-12 | Legal citations from the InsightPackage listed under Analysis | C | Pending `Q12` |
| DI-FR-AN-13 | Skeleton for chips and tables; drawer lazy-loaded | M | — |

### 4.7 Reflection Questions step

*(PRD §6.7; Design §4e, §4f, §8.)*

The step sits at the top of the Decision section. On opening, the card shows the AI questions as a read-only preview with three header buttons.

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-RQ-01 | Card title "Reflection Questions" with the AI-generated question count and a status line ("Resolve before making a decision", a countdown or the call window) | M | The status line is a polite live region |
| DI-FR-RQ-02 | Question preview: AI questions read-only (no tick boxes) until an option is picked | M | — |
| DI-FR-RQ-03 | Header buttons Send to Claimant · Call Claimant · Skip Questions; the open option is highlighted; a chevron collapses / expands the open option's rows | M | `aria-pressed` on options; `aria-expanded` on the chevron |
| DI-FR-RQ-04 | Switching between Send and Call clears what was entered; logged calls stay | M | — |
| DI-FR-RQ-05 | Questions with checkboxes: AI questions start unticked, added questions start ticked | M | — |
| DI-FR-RQ-06 | Add question ("Type your question here…") adds an adjudicator question marked "Adjudicator", also shown in the rail widget; removable with the trash icon after "Are you sure you want to remove this question?" (red) | M | `POST` / `DELETE …/reflection/questions`; only unsent adjudicator questions can be removed; fact linkage per `Q23` |
| DI-FR-RQ-07 | Cancel clears what was entered and returns to the preview; asks "Are you sure you want to cancel? Everything you entered will be cleared." (red) when anything was entered | M | — |
| DI-FR-RQ-08 | Send to Claimant footer button: disabled until a question is ticked (hover / focus hint "Select at least one question"); sends straight away, no confirmation | M | `POST …/reflection/send`; workspace message "Send to Claimant: N questions sent." |
| DI-FR-RQ-09 | Awaiting response: questions view-only; header "Awaiting response"; status line "Sent date time · response due in 47h 59m" counting down; rail marks each question Sent; adjudication stays locked | M | Countdown from the server `deadlineAt` (48 hours after sending, `Q5`, `Q22`); the browser never decides expiry; refetch at zero; polling every 30 s |
| DI-FR-RQ-10 | Call Claimant: call outcome Call answered / No answer (nothing selected at first); "Call attempt n of 2" | M | At the limit the counter turns red and both outcomes lock; the limit is a single server setting |
| DI-FR-RQ-11 | No answer: Message left checkbox confirming the standard message, which names the call-back deadline set by the system (2 full business days from 12 AM tonight; Saturday and Sunday skipped); optional Additional message (≤ 300 characters) | M | Deadline from the server; later attempts keep the same deadline; wording per `Q9` |
| DI-FR-RQ-12 | Log attempt is available once Message left is ticked (hint "Tick the message you left for the claimant first"); saves straight away and returns to the preview | M | `POST …/reflection/contact-attempts`; status line "1 unanswered call · call window ends 10/30/2026, 12:00 AM" |
| DI-FR-RQ-13 | Contact attempts list: "Call n · No answer · message" with time | M | — |
| DI-FR-RQ-14 | Call answered: ticking a question picks Call answered and opens a Claimant response box under it; Save Responses is disabled until Call answered is chosen, a question is ticked and every ticked question has a response (hint "Select a question and enter the claimant response") | M | `POST …/reflection/handled`; no confirmation |
| DI-FR-RQ-15 | Call attempt limit reached message: "Call attempt limit reached (2 of 2). Choose Send to Claimant to send the questions to the claimant portal, or proceed without." | M | — |
| DI-FR-RQ-16 | Skip Questions asks "Are you sure you want to proceed to adjudication without considering the reflection questions?" then unlocks | M | `POST …/reflection/proceed-without`; audited. Only this confirmed Skip ships; the prototype's instant "Proceed without Reflection Questions" button does not (`Q29`, answered) |
| DI-FR-RQ-17 | Automatic close: when the response deadline or call window passes, the server closes the request and adjudication unlocks | M | The UI learns by polling; the notice centre records it |
| DI-FR-RQ-18 | After the step, the card leaves the Decision section; the answers stay in the rail widget | M | — |
| DI-FR-RQ-19 | View Responses in the Decision header, left of Collapse, once answers are in; shows / hides the card ("Reflection Question Responses", or "Record of Reflection Questions" after a call), read-only, with each answer, who gave it and when; reads Hide Responses while open | M | Expands the section if needed; no count or status pills |
| DI-FR-RQ-20 | A new claimant reply highlights View Responses green with a NEW tag and the tooltip "New claimant response received" until opened; answers saved on a call show it plain | M | "Viewed" state saved per adjudicator on the server (`Q13`) |
| DI-FR-RQ-21 | Locked decision rows faded and unavailable; Complete disabled until the step is complete | M | — |
| DI-FR-RQ-22 | Reflection questions come from the API and are delivered to the claimant through the claimant portal | M | Replaces the prototype's `localStorage` channel (`js/reflection-channel.js`); `Q13`, `Q25`, `Q31` |

**Adjudication lock — exact notice-centre texts** (PRD §6.7, Design §8):

| Reflection question state | API status | Adjudication | Notice centre message |
|---|---|---|---|
| Not yet reviewed | `need_review` | Locked | "Adjudication process locked — review reflection questions to proceed." |
| Sent, awaiting response | `sent` | Locked | "Adjudication process locked — Response Not Received. Awaiting claimant response or deadline." |
| Response received | `received` | Unlocked | "Reflection question response received · date time" |
| Answered on a call | `handled` | Unlocked | "Reflection questions answered on a call with the claimant · date time" |
| Skipped | `proceeded` | Unlocked | "Proceeded without reflection questions · date time" |
| Deadline passed (closed automatically) | `closed` (reason `deadline`) | Unlocked | "Reflection question request closed without response · date time" |
| Call window passed after unanswered calls | `closed` (reason `call_window`) | Unlocked | "Claimant not reached by phone — closed to decision · date time" |

The Spec §5.2 type also lists `no_questions` and `deadline_expired`. Their screen behaviour is in [03 §9.4](03-ui-workflow.md#94-states).

Rail footer "How we proceeded": Sent to claimant · Called claimant · Skipped questions · No reply by the deadline · No contact on call.

### 4.8 Decision for each issue

*(PRD §6.8; Design §4g.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-DC-01 | Decision section collapsed on opening; Collapse / Expand | M | — |
| DI-FR-DC-02 | Issue row: sub type, recommendation, AI Reasoning badge (hover / focus shows the reasoning in a popover), decision status Pending → Allowed, Denied or Cleared | M | Faded while locked; issues can still be opened and read |
| DI-FR-DC-03 | Hint: "Ticked means you agree with the AI. Select the edit icon ✎ to choose a different subtype or decision." | M | Hidden once the issue is submitted |
| DI-FR-DC-04 | Accept Subtype card: large tick box, AI sub type, edit (pencil) button; ticked by default | M | Tooltip "Choose a different subtype / decision"; accessible name "Change the subtype (AI: …)"; the card keeps its default look (no amber) |
| DI-FR-DC-05 | Accept Decision card: the same for the AI decision ("No issue" saves as Cleared) | M | — |
| DI-FR-DC-06 | The edit button (or unticking) strikes through the AI value and shows the New subtype / New decision dropdown on the same row; focus moves to the dropdown; the edit button hides | M | — |
| DI-FR-DC-07 | New decision offers Allow, Deny and Clear; ticking the box again restores the AI value | M | Options per `Q7`, `Q21` |
| DI-FR-DC-08 | On a "No issue" issue, unticking Accept Subtype also unticks Accept Decision | M | — |
| DI-FR-DC-09 | AI REASONING (both boxes ticked): the full AI reasoning, with Accept Reasoning and Add to Reasoning below | M | — |
| DI-FR-DC-10 | Accept Reasoning is final: the label becomes "Reasoning Accepted"; Add to Reasoning is no longer available | M | `POST …/reasoning/accept` |
| DI-FR-DC-11 | Add to Reasoning opens "Additional Reasoning" ("Add to the AI reasoning") with Cancel / Save reasoning; Save (or Ctrl+Enter) asks "Are you sure you want to save this reasoning?"; repeatable until accepted; additions show the adjudicator's name and time and cannot be edited | M | `POST …/reasoning`; never copied into the determination text |
| DI-FR-DC-12 | YOUR REASONING (either box unticked): heading in the AI REASONING style and a required text box (≤ 2000 characters) replacing the AI reasoning | M | Counter; required error text |
| DI-FR-DC-13 | Determination text: editable, prefilled with the AI text; help text "AI generated · Please review and edit as appropriate because this text will be included in the determination text."; Reset restores the AI text after "Are you sure you want to reset the determination text?" (red) | M | The formal text sent to the claimant; template wording approved by NHES (`Q8`) |
| DI-FR-DC-14 | Summary next to Submit: issue · sub type · decision (e.g. "Able · Illness or Injury · Allow"; "No issue found" for a cleared issue); "Subtype not chosen" / "Decision not chosen" until picked | M | Follows the ticks and dropdowns live |
| DI-FR-DC-15 | Submit issue (Submit Able, Submit Available, Submit Work Refusal): disabled until every needed choice is made; the note says what is missing, e.g. "To record the decision, choose the decision and give your reasoning."; no confirmation | M | `POST …/decision/issues/{area}/submit`; the issue locks, shows its status and closes |
| DI-FR-DC-16 | Notice centre after Submit: "Issue: Allowed / Denied / Cleared (override) saved. n issues left to decide." (green); after the last: "… saved. All issues are decided. Select Complete to finish the decision." (amber, stays up) | M | "(override)" added when the sub type or decision was changed |
| DI-FR-DC-17 | The open issue panel is up to 560 px tall before it scrolls; other issues show their own status | M | — |
| DI-FR-DC-18 | Draft autosave of choices, reasoning and determination text 800 ms after the last change; Saving… / Saved indicator | S | `PUT …/decision/issues/{area}` with `If-Match`; on 412 refetch and reapply; a failed save keeps the local edit and shows a retry toast |
| DI-FR-DC-19 | Every override records the AI value, the chosen value, the reasoning, the adjudicator and the time | M | Backend audit; used for G6 |

### 4.9 Complete

*(PRD §6.9.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-CP-01 | Adjudicator Notes: optional, ≤ 2000 characters, with counter | M | Added to Notes tagged Decision on Complete |
| DI-FR-CP-02 | Complete checks that every issue is submitted; disabled while locked | M | — |
| DI-FR-CP-03 | No issue submitted: "No decisions yet. Submit each issue's decision before completing." (amber), and the first issue opens | M | Nothing saved |
| DI-FR-CP-04 | Some pending: "Issue names is/are still pending. Submit its/their decision before completing." (amber), and the first pending issue opens | M | Nothing saved |
| DI-FR-CP-05 | Otherwise asks "Are you sure you want to complete this decision?" | M | Cancel saves nothing |
| DI-FR-CP-06 | Completed: "Decision completed — Able: Allowed · Available: Cleared · Work Refusal: Cleared." (green), plus "Adjudicator note added to the claim." when a note was given; the button reads Completed; all decision controls locked | M | `POST /claims/{id}/determination` with `Idempotency-Key`; double submit prevented; dashboard queries invalidated |
| DI-FR-CP-07 | A completed claim opens read-only on any later visit | M | `readOnly` from the API |
| DI-FR-CP-08 | Open High-severity flags do not block Complete; the confirmation shows a warning | S | Pending `Q6` |

### 4.10 Right rail

*(PRD §6.10.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-RL-01 | Every widget collapses to its header | M | Collapse button tooltip "Expand / Collapse name"; `aria-expanded` |
| DI-FR-RL-02 | Relevant Timeline: dated events, one line each; an info icon shows when and from where each was collected; View more / View less | M | Full text on hover / focus |
| DI-FR-RL-03 | Document List / Evidence Gap: expected vs received evidence and its relevance; gaps highlighted in red | M | Gap also marked by icon / text |
| DI-FR-RL-04 | Reflection Questions widget: questions with origin (AI Generated / Adjudicator) and state (Sent / Answered); "Review Reflection Questions >" opens the step while it is open | M | Expands Decision and scrolls to the step |
| DI-FR-RL-05 | Answered badge: hover or select opens the answer — source, time, question, answer, uploaded documents, who answered; stays open to select and copy; ✕, Esc or a click outside closes | M | Popover keyboard-operable |
| DI-FR-RL-06 | A "How we proceeded" footer replaces the Review link once the step is complete | M | Values per §4.7 |
| DI-FR-RL-07 | Empty: "No reflection questions available · No AI or adjudicator questions to display." | M | — |
| DI-FR-RL-08 | Notes compose "Add a note on this claim…": ≤ 500 characters; Enter saves, Shift+Enter adds a line; tagged General | M | `POST /claims/{id}/notes`; optimistic |
| DI-FR-RL-09 | Notes feed: every note on the page, newest first, tagged General, issue name or Decision, with time and author initials; read-only once saved | M | Empty: "No notes available · Add a note above, or from an issue's Notes tab or the Adjudicator Decision." |
| DI-FR-RL-10 | Skeleton rows in each widget | M | — |

### 4.11 Claimant History drawer

*(PRD §6.11; Design §4h.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-HI-01 | Drawer with Search & Filter and Previous Claims collapsible cards; results scroll inside the drawer | M | Drawer behaviour per `DI-FR-SH-06`; lazy-loaded |
| DI-FR-HI-02 | Reset filters in the Search & Filter header returns to the default view (current benefit year, its latest five weeks); greyed out at the default | M | Does not change Sort by |
| DI-FR-HI-03 | Benefit year multi-select shown as "BYE: December 31, 2026"; the current year picked by default; removing a year drops its picked weeks | M | — |
| DI-FR-HI-04 | Week Ending checklist of the picked years' week-ending dates, newest first, no month labels; the latest five of the current year ticked by default; the field shows "08/01/2026 +4"; Clear unticks all | M | No year picked: "Choose a benefit year to list its week-ending dates." |
| DI-FR-HI-05 | Issue type multi-select; Any / All appears with two or more picked | M | — |
| DI-FR-HI-06 | Sub-issue multi-select, always shown; lists only sub-issues of the picked issue types, grouped by issue type; removing an issue type drops its sub-issues | M | None picked: "Choose an issue type to list its sub-issues." |
| DI-FR-HI-07 | Decision multi-select: Allow, Deny, Not Applicable; a week matches when any issue has a picked decision; the other issues in the row are dimmed | M | — |
| DI-FR-HI-08 | Discrepancy multi-select: Contradictory statement, Date discrepancy, Employer vs claimant, Missing document, No discrepancy | M | — |
| DI-FR-HI-09 | Final Decision multi-select: Same as AI Recommendation, Subtype Changed, Decision Changed | M | Needs a stored comparison value (`Q14`) |
| DI-FR-HI-10 | Adjudicator multi-select; "(you)" marks the signed-in adjudicator | M | — |
| DI-FR-HI-11 | Sort by: Newest first (default), Oldest first, lowest / highest conversation quality, lowest / highest document quality | M | Quality source per `Q24` |
| DI-FR-HI-12 | Results summary, e.g. "BYE: December 31, 2026 · 1 filter on · newest first"; no week or option counts | M | Live-announced on change |
| DI-FR-HI-13 | Previous claim row: Week Ending (BYE), issues line with sub-issue and decision on one line with More / Less, adjudicator and final decision with the Decision gavel icon, discrepancy and appeal chips, conversation and document ratings | M | — |
| DI-FR-HI-14 | View opens that week in a new tab, read-only, with the banner "Previous claim · Week ending … · View only"; Decision section and notices hidden | S | Route `/claims/:claimId/view`; pending `Q15` |
| DI-FR-HI-15 | Empty: "No weeks match these filters. Reset the filters to see every week." | M | — |
| DI-FR-HI-16 | Filters sent to the API as query parameters; claimant identity never in the browser URL | M | `GET /claimants/{id}/history?…` |

### 4.12 Document viewer

*(PRD §6.12; Spec §4.3.7. New: the prototype's View buttons do nothing.)*

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| DI-FR-DV-01 | Every View button opens the viewer in a modal; the header shows file name, type, size and received date | M | Esc closes; focus returns to the button |
| DI-FR-DV-02 | PDFs rendered in-app (pdf.js, lazy-loaded, worker self-hosted) with page navigation (buttons and ← →), zoom and fit-to-width | M | — |
| DI-FR-DV-03 | Images rendered inline with zoom | M | Text alternative = document name and type |
| DI-FR-DV-04 | The conversation transcript opens in the same viewer as formatted text | M | — |
| DI-FR-DV-05 | Files fetched with the bearer token as a blob; blob URL revoked on close | M | No signed links reach the browser |
| DI-FR-DV-06 | View only, no download | M | Pending `Q16` |

## 5. UI and visual parity requirements

*(PRD §7 — Confirmed. This is a rebuild, not a redesign.)*

| ID | Requirement |
|---|---|
| DI-UI-01 | Pixel parity with the prototype and the approved screenshots at 1440 px, 1280 px and 1024 px, for every state listed in Design §5 and D1 §3 |
| DI-UI-02 | One source of design tokens. All colours, spacing, radii, shadows and type sizes come from `css/tokens.css`, `css/components.css`, `css/app-new.css` and `css/ai-analysis-brief.css`, ported to shadcn CSS variables and the Tailwind `@theme`. No hard-coded values in components |
| DI-UI-03 | shadcn/ui components restyled to the prototype: Button, Input, Textarea, Checkbox, Select, multi-select (Popover + Command), Tabs, Collapsible, Popover, Tooltip, Dialog, Sheet (drawers), Badge / pills, Table, Progress / meter, Skeleton, Sonner toast. The default shadcn look must not appear anywhere |
| DI-UI-04 | Typography: Manrope (400–800), bundled locally (`@fontsource-variable/manrope`), not loaded from Google Fonts |
| DI-UI-05 | Icons: `lucide-react`, using the same icon as the prototype's `data-lucide` name for each element (including the Decision gavel used in Claimant History) |
| DI-UI-06 | Copy: all labels, hints, tooltips, confirmation questions, notice-centre messages and empty states exactly as in the design documents and prototype, held in i18n resource files (`en`) |
| DI-UI-07 | Motion: drawer, popover, notice-centre and collapse transitions match the prototype timing; `prefers-reduced-motion` removes them |
| DI-UI-08 | Responsive: desktop-first; designed for 1440 px, supported down to 1024 px; below 1280 px the right rail stacks under the main column; no horizontal page scroll; phones are not a target for staff use. WCAG 2.2 1.4.10 Reflow (320 CSS px) is a documented exception, pending the accessibility lead's acceptance (`Q28`, answered) |
| DI-UI-09 | Remove prototype-only dependencies: Pico CSS, `lucide@latest` from unpkg and other CDN scripts are not used; everything is bundled |
| DI-UI-10 | Sign-off method: Playwright visual snapshots of each screen and state, compared side by side with the prototype and approved screenshots |

## 6. Non-functional requirements

*(PRD §9 — Confirmed, except where marked proposed.)*

| ID | Area | Requirement |
|---|---|---|
| DI-NFR-01 | Performance | Initial route ≤ 250 KB gzipped JS; route-level code splitting; PDF viewer, trace drawer and history drawer lazy-loaded; Lighthouse desktop performance ≥ 90 |
| DI-NFR-02 | Responsiveness | Claim file usable (skeletons replaced) within 2 s on the agency network at p75 (proposed); interactions respond within 100 ms |
| DI-NFR-03 | Availability | 99.9% during agency business hours (proposed); a friendly maintenance page when the API is down |
| DI-NFR-04 | Browsers | Last two versions of Chrome, Edge, Firefox and Safari on agency desktops |
| DI-NFR-05 | Devices | Desktop and laptop, 1024 px and up |
| DI-NFR-06 | Accessibility | **WCAG 2.2 AA** (W3C), the project's compliance target (§7.1). The PRD lists WCAG 2.1 AA as required and 2.2 AA as targeted |
| DI-NFR-07 | Internationalisation | All copy in resource files; English at launch; locale-aware dates and numbers |
| DI-NFR-08 | Resilience | No loss of entered text on network failure or token renewal; drafts saved to the server |
| DI-NFR-09 | Security | Security headers per Spec §6.2 (CSP, HSTS, `nosniff`, `X-Frame-Options: DENY`, strict referrer, Permissions-Policy, `no-store` on API responses, exact-origin CORS); FedRAMP controls per [11 §4](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping) |
| DI-NFR-10 | Privacy | No PII in URLs, logs, analytics or browser storage; only the SSN last four digits ever reach the browser |
| DI-NFR-11 | Observability | `X-Request-Id` on every call; front-end errors reported to the agency-approved monitoring tool without PII |
| DI-NFR-12 | Audit | Every state-changing action recorded by the backend with user, time, request ID, old and new values: flag resolution, every reflection action, contact attempts, reasoning additions, draft changes, issue submits, Complete, notes, pins |
| DI-NFR-13 | Maintainability | TypeScript strict; ≥ 80% line coverage on `features/` and `api/`; lint, type-check and tests pass on every pull request |

## 7. Standards and compliance

### 7.0 Compliance and Standards (overview)

- **Compliance scope:** FedRAMP and W3C standards only (project owner decision, 30 Nov 2026). Mapping: [11](11-compliance-requirements-mapping.md).
- **Difference from the source PRD.** PRD §10 lists further standards. They are recorded here as **out of the documented compliance scope**, and are reintroduced only with the project owner's approval:
  - Section 508
  - ADA Title I/II
  - NH IT Accessibility Policy
  - NIST CSF 2.0
  - OWASP ASVS / Top 10
  - NIST SP 800-63-4
  - 20 CFR Part 603
  - NH RSAs 282-A, 359-C, 507-H, 91-A
  - DOL UI Performs
  - Title VI / LEP
  - NIST AI RMF

  Some of their substance remains because it is a **product rule** (§7.3) or a FedRAMP control (§7.2).

### 7.1 Accessibility (W3C)

| Requirement | Status |
|---|---|
| WCAG 2.2 Level AA for every screen and state | Confirmed |
| WAI-ARIA 1.2 and the ARIA Authoring Practices patterns: disclosure, tabs, dialog and drawer, popover / tooltip, multi-select listbox, checkbox, sortable table, meter, live regions | Confirmed |
| Valid HTML and CSS; landmarks, ordered headings, labelled controls | Confirmed |
| Hover-only content is also available on focus, and is dismissible and hoverable (1.4.13): AI Recommendation pill, AI Reasoning badge, readiness breakdown, Answered popover, notice-centre full text, issue full names, timeline info icons | Confirmed (PRD §10.1) |
| Status never by colour alone; contrast ≥ 4.5:1 text and ≥ 3:1 UI components, including the faded locked rows | Confirmed |
| Text resize to 200% without loss | Confirmed |
| Reflow at 320 CSS px: **documented exception**; the approved design stays desktop-only (`Q28`, answered by the project owner) | Verify (accessibility lead acceptance) |
| No time limits without warning and extension: the idle warning lets the adjudicator stay signed in | Confirmed |

### 7.2 Security and cloud hosting (FedRAMP)

| Requirement | Status |
|---|---|
| FedRAMP Moderate (as stated in the PRD); the final level is set by the approved hosting (`Q17`, `Q32`) | Confirmed (framework) / Verify (level, boundary) |
| Baseline controls from the NIST SP 800-53 Rev. 5 catalog: account management and least privilege (AC-2, AC-3, AC-6); session lock and termination (AC-11, AC-12); audit (AU-2, AU-3, AU-12); identification and authentication (IA-2, MFA at MVP); transmission confidentiality and FIPS cryptography (SC-8, SC-13); protection at rest (SC-28); input validation and error handling (SI-10, SI-11) | Proposed mapping ([11 §4](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping)) |
| Frontend security rules: tokens in memory only; no third-party scripts at runtime; strict CSP; AI and claimant text rendered as text (no `dangerouslySetInnerHTML`); documents fetched as blobs and revoked on close; no PII in URLs or storage; dependencies scanned in CI | Confirmed (PRD §10.2) |

### 7.3 Product rules kept from the source PRD (not compliance standards)

| # | Rule | Source |
|---|---|---|
| P1 | The AI recommends; only the adjudicator decides. `determination` is always null and `requires_human_issuance` true; nothing is submitted without the adjudicator selecting Submit and Complete | PRD §1.2, §10.5, §10.6 |
| P2 | Ticked "Accept" cards are a convenience, never an automatic decision | PRD §10.5 |
| P3 | Every override records the AI value, chosen value, reasoning, adjudicator and time; the override rate is never a performance target | PRD §10.6, `DI-FR-DC-19` |
| P4 | Labels say "AI Recommendation" and "AI generated"; the determination text must be reviewed | PRD §10.6 |
| P5 | Data minimisation: only the last four SSN digits reach the browser; the claimant-name search stays in memory; no claimant name in URLs | PRD §10.4 |
| P6 | The claimant never sees the AI recommendation, reasoning, confidence or routing; only the adjudicator-approved determination text reaches them | PRD §10.4 |
| P7 | The determination text must state the reason and carry the appeal-rights notice in NHES-approved wording | PRD §10.5, `Q8` |
| P8 | InsightPackage model, prompt and policy versions are kept with the decision for audit (`provenance`) | PRD §10.6, Spec §5.2 |

## 8. Release and acceptance criteria

*(PRD §14 — Confirmed.)* A release is accepted when all of the following pass:

1. **Visual parity:** every screen and state in the parity map ([05 §6](05-component-inventory.md#6-prototype-to-react-parity-map)) matches the prototype and approved screenshots (Playwright visual snapshots reviewed and signed off).
2. **Feature parity:** every requirement marked M in Section 4 is implemented and ticked.
3. **End-to-end golden path** against the Python API ([09 §4.1](09-testing-strategy.md#41-golden-path)).
4. **Reflection paths:**
   - call answered → Save Responses
   - no answer ×2 → limit → call-window auto-close
   - Skip Questions
   - response deadline auto-close
5. **Negative paths:**
   - wrong password
   - missing role
   - expired token renewal
   - 409 on a locked decision
   - 412 stale draft
   - already completed
   - offline and reconnect
   - Complete with pending issues
6. **Accessibility:**
   - zero axe violations in CI
   - a manual audit with screen readers ([09 §11.4](09-testing-strategy.md#114-assistive-technology-and-browser-matrix))
   - a keyboard-only pass of every popover, drawer and hover detail
   - a 200% zoom pass
7. **Security:**
   - the dependency scan is clean of high and critical issues
   - CSP and headers verified
   - no tokens or PII in storage, URLs or logs
   - security review sign-off
8. **Quality gates:** lint, type-check and unit / component tests pass; ≥ 80% coverage on `features/` and `api/`.
9. **Performance:** the budgets in `DI-NFR-01` are met.
10. **UAT:** sign-off by the NHES product owner and adjudication lead.

### 8.1 Compliance acceptance criteria

*(Proposed; each points to rows in [11](11-compliance-requirements-mapping.md).)*

| ID | Criterion | Mapping |
|---|---|---|
| DI-CMP-01 | Automated axe checks with WCAG 2.2 AA tags report zero violations in component and E2E tests | `CMP-A11Y-01`…`CMP-A11Y-20` |
| DI-CMP-02 | The manual WCAG 2.2 AA test matrix ([09 §11.2](09-testing-strategy.md#112-wcag-22-aa-manual-test-matrix)) is complete, with every failure fixed or accepted by the accessibility lead | `CMP-A11Y-*`, `CMP-W3C-03` |
| DI-CMP-03 | A keyboard-only pass covers every hover detail, popover, drawer, multi-select, sortable header and table row | `CMP-A11Y-02`, `CMP-A11Y-13`, `CMP-A11Y-20` |
| DI-CMP-04 | Built pages validate as HTML, and ARIA use follows WAI-ARIA 1.2 / APG | `CMP-W3C-01`, `CMP-W3C-02` |
| DI-CMP-05 | No token, PII or claim data in `localStorage`, `sessionStorage`, URLs or console logs; only the SSN last four digits in responses and screens | `CMP-FED-SC-28`, `CMP-FED-AC-6` |
| DI-CMP-06 | Sign-out and idle timeout clear the token, query cache and per-claim state; a 401 triggers one refresh, then sign-in | `CMP-FED-AC-11`, `CMP-FED-AC-12`, `CMP-FED-IA-11` |
| DI-CMP-07 | Every request carries `X-Request-Id`; the backend records the audit events in `DI-NFR-12` | `CMP-FED-AU-2`, `CMP-FED-AU-3`, `CMP-FED-AU-12` |
| DI-CMP-08 | AI, claimant and adjudicator text renders as text (XSS payload tests pass); request bodies are schema-built | `CMP-FED-SI-10` |
| DI-CMP-09 | Error messages are safe and show the request ID only | `CMP-FED-SI-11` |
| DI-CMP-10 | The production build excludes mocks, the Demo accounts panel and devtools | `CMP-FED-CM-7` |
| DI-CMP-11 | CSP and security headers per Spec §6.2 are present in each environment | `CMP-FED-SC-7` |
| DI-CMP-12 | Dependency and secret scans are clean of high and critical issues; an SBOM is produced per release; no runtime CDN scripts | `CMP-FED-RA-5`, `CMP-FED-SR-3` |
| DI-CMP-13 | The evidence log ([11 §6](11-compliance-requirements-mapping.md#6-evidence-log)) is complete and signed by the named owners (`Q34`); no compliance claim is made without it | All |

## 9. Differences between the prototype and the requirement sources

### 9.1 Technical Specification v0.1 vs Design Document v1.3

*(PRD §13.4 — Confirmed. This set follows the design document and the PRD user decisions.)*

| Area | Specification v0.1 | Follow (PRD / design v1.3) |
|---|---|---|
| Reflection step options | Proceed with / without; Send to Claimant or Handle Independently | Send to Claimant · Call Claimant · Skip Questions |
| Deadlines | 24 h response, 24 h call window; manual "Close & proceed" | 48 h response; call window 2 full business days from 12 AM; automatic close |
| Call attempts | Unlimited | 2, then the options lock |
| After answers | The record replaces the workspace | The card leaves Decision; View Responses with a NEW highlight |
| Decision controls | Allow / Deny / Clear buttons, autosave, one final "Issue determination" | Accept Subtype / Accept Decision cards with edit, Submit per issue, then Complete |
| Reasoning | AI reasoning + additions | Same, plus YOUR REASONING (required) when the AI value is changed |
| Top bar | Three notices + status pill | One notice-centre message |
| Analysis tab | Finding, recommendation and confidence cards | Full analysis briefing with facts, findings and trace drawer |
| Claimant History | Important History + search + issue filter; View out of scope | BYE / Week Ending / Issue / Sub-issue / Decision / Discrepancy / Final Decision / Adjudicator filters, sort, View read-only (`Q15`) |
| Dashboard page size | 10 | 5 |
| Product name | Decision Insight | DecisionInsights (`Q2`, answered) |
| Client state | Redux Toolkit | TanStack Query + local state, no Redux |
| Sign in | OIDC SSO only | JWT now, OIDC SSO at MVP |

### 9.2 Prototype vs design and PRD

| Area | Prototype | Design / PRD | Handling |
|---|---|---|---|
| Brand | "ClaimInsights" / "CI" on login and Dashboard, "DecisionInsights" / "DI" on the claim file | One name | **Decided:** "DecisionInsights" (`DI-FR-SH-11`, `Q2`) |
| Skip without confirmation | "Proceed without Reflection Questions" in the How-to-proceed row applies at once; the header "Skip Questions" asks first | Skip asks for confirmation | **Decided:** only the confirmed Skip ships (`Q29`) |
| Narrow-screen layouts | Breakpoints down to 640 px and below | Desktop only, 1024 px and up | **Decided:** not carried forward; reflow is a documented exception (`Q28`) |
| Reflection deadlines | Browser timers (`RQ_EXPIRY_MS` 48 h; `businessDaysDeadline`) lost on refresh | Server timestamps | Prototype only |
| Reflection channel | `localStorage` key `ci_reflection_request` | Shared reflection API | `DI-FR-RQ-22` |
| Document View | Buttons do nothing | Document viewer | `DI-FR-DV-*` (new) |
| Readiness | Static `READINESS_INPUTS` sample | API value; formula `Q4` | `DI-FR-OV-05` |
| Claim Insights "Reflection questions" | Always "Answered", even before any action | Reflects the real status | `DI-FR-OV-03` |
| Dashboard default filter | The last 30 days from today hides the August-2026 sample rows | Same rule; real data is recent. Design screenshots were taken with the date set to 08/28/2026 | Mock dates relative to today (`R9`) |
| Pins, notes, decisions | Lost on reload | Saved on the server | `DI-FR-DB-09`, `DI-FR-RL-08`, `DI-FR-DC-18` |
| Previous-claim view | `?previousClaim=` on the same page | `/claims/:claimId/view` | `DI-FR-HI-14`, `Q15` |

### 9.3 Sample-data inconsistencies in the prototype

*(Prototype only — not carried into the main fixtures; see `Q30`. Until it is answered, A11 applies: the "documents dated before the injury" case is kept as the named test scenario `date-anomaly`.)*

| Item | Values seen | Where |
|---|---|---|
| Able To Work recommendation vs conclusion | Pill "Deny"; Conclusion and Decision reasoning say the claimant "meets the eligibility requirements" | `claim-file-process-new.html` (issue rows, Conclusion, Decision) |
| Hospital stay | 08/03–08/04 (Facts, Conversation) vs 08/04–08/05 (Relevant Timeline) | Facts table; timeline |
| Clearance date and restrictions | 08/05 with restrictions (Conversation) vs 08/06 "with no restrictions" (Timeline, Key Findings) | Conversation; timeline; Conclusion |
| Document dates | 05/20/2026, earlier than the 08/03/2026 injury (the Analysis Lab flags this as an attention item) | Documents tab; `js/ai-analysis-brief.js` |
| Documents received | "6 of 7 received · 1 missing" (Claim Insights) vs "2 of 3 received · 1 gap" (Evidence Gap widget) | Overview; rail |
| Employer | "Northstar Logistics" (Dashboard drawer) vs "Harbor Logistics" (Timeline) | Dashboard; timeline |
| Filed date | "May 20 · On time" vs `data-filed-date` 2026-08-20 | Dashboard rows |
| Claim IDs | "CLM-2024-…" with 2026 dates | Dashboard |
| Reported circumstance | "Hospitalization + childcare", with no childcare facts in the conversation | Claim Insights; Attention Required |
| Able Documents tab | The same files listed twice | Issue Documents tab |
