# 01 — Project Overview

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims (State of New Hampshire unemployment insurance) |
| **Document** | Project overview, scope, responsibilities, open questions and glossary |
| **Version** | 0.9 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft, written from the PRD v0.1, the Claim File Design Document v1.3, the Frontend Technical Specification v0.1, the Reading Guide and the approved prototype · 0.2 (30 Nov 2026): project owner answered `Q2`, `Q27`, `Q28`, `Q29` (§10.4); working assumptions A10–A12 for `Q1`, `Q30` and the NHES / backend questions; A6 updated; new §10.5 "Questions to send" · 0.3 (1 Dec 2026): working decisions recorded in §10.4 — page-by-page build and service-level mocks (M3) · 0.4 (1 Dec 2026): the Demo accounts panel is not built (§10.4, §8) · 0.5 (1 Dec 2026): Q11 working answer logged (§10.4): the Analysis tab is built on a PLACEHOLDER; Q11 stays open · 0.6 (1 Dec 2026): M8 split into 8a / 8b / 8c and the document viewer's look logged (§10.4) · 0.7 (1 Dec 2026): Q15 working answer logged (§10.4): the previous-week view is built behind a switch; Q15 stays open · 0.8 (2 Dec 2026): M9 plan decisions: two reviews (9a / 9b), Decision rows shown locked in M9, mock auto-reply (§10.4) · 0.9 (2 Dec 2026): M10b: decisions logged — M10 in two parts; a completed claim is read-only as a whole; `Q6` working answer used (warning only) |
| **Date** | 1 December 2026 |
| **Status** | Draft for review |
| **Owner** | TBD (product owner) |
| **Related documents** | [02 PRD](02-prd.md) · [03 UI Workflow](03-ui-workflow.md) · [04 Technical Architecture](04-technical-architecture.md) · [05 Component Inventory](05-component-inventory.md) · [06 API Contracts](06-api-contracts.md) · [07 Data Models](07-data-models.md) · [08 Coding Standards](08-coding-standards.md) · [09 Testing Strategy](09-testing-strategy.md) · [10 Development Roadmap](10-development-roadmap.md) · [11 Compliance Mapping](11-compliance-requirements-mapping.md) |

> **In plain words**
>
> When a claimant's weekly unemployment claim is flagged, an NHES staff member (the **adjudicator**) must decide three things: was the person **able to work**, **available for work**, and did they **refuse suitable work**? DecisionInsights puts everything the adjudicator needs for that decision on **one page**:
> - an AI summary of the claim
> - the claimant's conversation with the ClaimInsights assistant
> - the uploaded documents
> - the warning flags
> - an AI recommendation per issue, which can be traced back to the claimant's words, the documents and the policy
>
> The AI only **recommends**. The adjudicator always **decides**: they accept or change each AI suggestion, submit each issue and complete the decision.
>
> This document is the starting point. It explains what we are building, what we are not building, who does what, and lists every open question in one place.
>
> **What to review:** the scope in Section 5, the responsibilities in Section 8 and the open questions in Section 10.

---

## 1. How to read this documentation set

### 1.1 Status labels used in every document

| Label | Meaning |
|---|---|
| **Confirmed** | Stated in an approved source: the approved prototype, the PRD, the Claim File Design Document v1.3, or the Technical Specification where the design is silent. |
| **Proposed** | Written in a source as a proposal, but **not yet agreed** with the backend developer or NHES. Must not be treated as final. |
| **Assumption** | Something we assume so work can continue. Listed in Section 9 and must be confirmed. |
| **TBD** | Not defined anywhere yet. Needs a decision. |
| **Verify** | An item whose applicability, version or date must be confirmed by the project owner or the security / compliance team. |
| **Prototype only** | Exists in the HTML prototype for demonstration and must **not** ship. |

### 1.2 Shared identifiers

- **Requirement IDs** come from the PRD v0.1 and are used unchanged in documents 02, 03, 05, 09 and 10:
  - functional requirements, e.g. `DI-FR-RQ-08`
  - UI parity requirements, e.g. `DI-UI-02`
  - non-functional requirements, e.g. `DI-NFR-04`
- **Open questions** are numbered `Q1`–`Q35` (Section 10):
  - `Q1`–`Q19` are copied from the PRD §13.3
  - `Q20`–`Q31` were found during the prototype and document analysis
  - `Q32`–`Q35` are compliance questions
- **Assumptions** are numbered `A1`–`A12` and **risks** `R1`–`R10` (Section 9).
- **Answered questions** keep their number and row. Each is marked **Answered** and listed in the decisions log ([§10.4](#104-decisions-log)).
- **Compliance IDs:** the mapping rows `CMP-…` are in [11](11-compliance-requirements-mapping.md), and the PRD compliance acceptance criteria `DI-CMP-…` are in [02 §8.1](02-prd.md#81-compliance-acceptance-criteria).
- **Milestones** are `M0`–`M13` ([10](10-development-roadmap.md)).
- **Source references** use these short forms:
  - **PRD §** — DecisionInsights PRD v0.1, 20 Nov 2026
  - **Design §** — Claim File Design Document v1.3, 9 Nov 2026
  - **Spec §** — Adjudicator Frontend Technical Specification v0.1, 9 Oct 2026
  - **RG** — Decision Insight Reading Guide, 9 Nov 2026

---

## 2. Background and problem

*(PRD §1.1 — Confirmed.)*

When a claimant's weekly certification is flagged, a New Hampshire adjudicator has to decide whether the claimant was able to work, available for work, and did not refuse suitable work.

Today the facts are spread across:
- the claimant's statements
- uploaded documents
- employer responses
- earlier weeks

The adjudicator pieces them together by hand, chases the claimant for missing information, and writes the determination text from scratch. The result:
- decisions are slow
- the reasoning behind them is hard to trace
- the federal timeliness and quality measures are at risk

## 3. Product vision

*(PRD §1.2 — Confirmed.)*

DecisionInsights puts everything an adjudicator needs for one flagged claim week on one page:
- an AI summary of the claim
- the conversation with the ClaimInsights Assistant
- the uploaded documents
- the flags that need attention
- a per-issue eligibility recommendation whose every fact and finding can be traced back to the claimant's own words, the documents and the policy relied on

From the same page the adjudicator:
- asks the claimant follow-up (**reflection**) questions
- accepts or changes the AI's sub type and decision for each issue
- writes or edits the reasoning and determination text
- submits each issue
- completes the decision

**The AI recommends; only the adjudicator decides.** The InsightPackage never carries a determination: `determination` is always null and `requires_human_issuance` is always true. Every change to the AI's suggestion is recorded as an override.

## 4. The two products in the prototype

The prototype in `poc-reference/` contains two products. Only the adjudicator product is built here.

| Product | Users | Prototype pages | In this project |
|---|---|---|---|
| **DecisionInsights** (adjudicator) | NHES merit staff | `login.html` (adjudicator account), `adjudicator-dashboard.html` (DEV), `claim-file-process-new.html` (approved), `ai-analysis-lab.html` (design source for the Analysis tab only), `claim-file-process-history.html` (work in progress) | **Yes**, except the work-in-progress variant ([§5.3](#53-out-of-scope)) |
| **ClaimInsights** (claimant) | Claimants | `claims.html`, `new-weekly-claim.html`, `claimant-chat.html`, `claimant-review.html`, `claimant-reflection.html`, `claimant-profile.html` | **No.** It is built in a separate repository (`claiminsight-development`), with its own PRD |

**The one link between the two products is reflection questions.**
- The adjudicator chooses **Send to Claimant**; the claimant answers in ClaimInsights; the answers appear in the claim file.
- In the prototype this link is `js/reflection-channel.js`, which uses browser `localStorage` (key `ci_reflection_request`). This is **Prototype only**.
- The product uses a **reflection API shared with ClaimInsights** (PRD `DI-FR-RQ-22`, `Q13`, `Q31`).

## 5. Scope

### 5.1 In scope — adjudicator workflow

*(PRD §4.1 — Confirmed.)*

| # | Screen / area | Prototype | Requirements |
|---|---|---|---|
| 01 | Sign in | `login.html` (adjudicator account) | `DI-FR-LG-*` |
| 02 | Claim File: page layout, top bar, notice centre | `claim-file-process-new.html` | `DI-FR-SH-*` |
| 03 | Overview (Claim Insights, readiness, Attention Required, Conversation / Documents / Conclusion tabs) | same | `DI-FR-OV-*` |
| 04 | Eligibility Recommendation (issue rows; Facts / Conversation / Documents / Conclusion / Notes tabs) | same | `DI-FR-EL-*` |
| 05 | Eligibility › Analysis tab and trace drawer | same, plus `ai-analysis-lab.html` | `DI-FR-AN-*` |
| 06 | Reflection Questions step (Send to Claimant, Call Claimant, Skip Questions) | same | `DI-FR-RQ-*` |
| 07 | Decision for each issue, and Complete | same | `DI-FR-DC-*`, `DI-FR-CP-*` |
| 08 | Right rail (Relevant Timeline, Document List / Evidence Gap, Reflection Questions, Notes) | same | `DI-FR-RL-*` |
| 09 | Claimant History drawer | same | `DI-FR-HI-*` |
| 10 | Document viewer | **New**: the prototype's View buttons do nothing | `DI-FR-DV-*` |

### 5.2 In scope — development-environment (DEV) page

*(PRD §4.2 — Confirmed.)*

| # | Screen | Prototype | Requirements |
|---|---|---|---|
| D1 | Adjudicator Dashboard (queue, search, filters, tabs, sort, pin, claim drawer) | `adjudicator-dashboard.html` | `DI-FR-DB-*` |

The design documents mark the Dashboard **DEV**: it is used in development and test to reach the claim file. It is built in React so the whole journey can be tested end to end. Whether it ships to production or is replaced by the agency's case-management queue is `Q1`.

### 5.3 Out of scope

*(PRD §4.3 — Confirmed.)*

- The claimant application (ClaimInsights), covered by its own PRD and repository.
- Supervisor role; queue assignment and reassignment; workload balancing; a dedicated audit-trail screen. The backend still audits every action.
- Concurrent-editing protection beyond draft versioning (one adjudicator per claim is assumed).
- Prototype-only controls: the Demo accounts panel, the "Test: Simulate claimant response" button and all hard-coded demo data.
- The prototype variant `claim-file-process-history.html`, with `js/prototype-history.js` and `css/app-history.css` (work in progress).
- Backend services: AI orchestration, the InsightPackage builder, reflection-question generation, document storage and virus scanning, notification of the claimant.
- Appeals, overpayments, monetary determinations and other parts of the wider New Hampshire UI system.

### 5.4 Prototype-only items that must not ship

*(PRD §7, Spec §7 — Confirmed. Details and replacements: [03 §15](03-ui-workflow.md#15-prototype-only-behaviour-and-its-replacement).)*

| Prototype item | What ships instead |
|---|---|
| "ClaimInsights" brand on the dashboard, "DecisionInsights" on the claim file | "DecisionInsights" on every screen (`Q2`, answered) |
| "Test: Simulate claimant response" icon in the top bar | Removed; replies arrive from the server |
| Demo accounts panel on the sign-in page | Not built, in any build (project owner, 1 Dec 2026; `DI-FR-LG-08` withdrawn). In development the prototype's demo accounts are typed in |
| Deadlines and call windows as browser timers, lost on refresh | Server timestamps and statuses, shown through polling |
| Confidence "0%" where the AI gave no score | "--" |
| Sample text that contradicts itself (see [02 §9.3](02-prd.md#93-sample-data-inconsistencies-in-the-prototype)) | All values come from the API |
| Decisions, notes, pins and flag resolutions lost on refresh | Saved to the server; drafts autosaved |
| Reflection questions passed through `localStorage` | The reflection API shared with ClaimInsights |
| Pico CSS from a CDN, inline styles, `lucide@latest` from unpkg, Google Fonts at runtime | Tailwind tokens, bundled `lucide-react` and a locally bundled Manrope font |

### 5.5 Phasing

*(PRD §4.4 — Confirmed.)*

| Phase | Content |
|---|---|
| **POC (React)** | All in-scope screens at visual and functional parity with the prototype and design documents. Wired to the Python API, with MSW mocks only for endpoints not yet delivered. JWT sign-in. |
| **MVP** | Agency single sign-on (OIDC) with MFA, hardened security, a full accessibility audit, production hosting, and agency data feeds (filed date, SSN last four, employer, amount, due date). |
| **Later** | A quality-reviewer read-only role, supervisor queue tools, legal citations in Analysis, and further languages for claimant-facing determination text. |

## 6. Users and personas

*(PRD §3 — Confirmed.)*

| Persona | Description | Key needs |
|---|---|---|
| **Adjudicator** (primary) | NHES merit staff member who decides flagged weekly claims | One page with all the evidence; fast checking of the AI's reasoning; clear lock and status messages; nothing lost on refresh |
| **Adjudicator using assistive technology** | Uses a screen reader, keyboard only, voice control, magnification or high contrast | Every popover, drawer, tab, chip and hover-only detail reachable by keyboard and announced correctly |
| **New adjudicator / trainee** | Learning the policy and the eligibility rules | The trace from fact to policy clause, plain labels, the hint text on the decision cards |
| **Quality reviewer** (later phase) | Reviews completed decisions for federal quality measures | A read-only claim file showing what the AI suggested, what the adjudicator chose and why |
| **Support / help-desk staff** (secondary) | Help staff with sign-in and errors | Request IDs on error screens; predictable states |

The claimant is upstream: they file through ClaimInsights and answer reflection questions there. **The claimant never sees the AI recommendation, reasoning, confidence or routing.**

## 7. Source documents and precedence

*(PRD §1.3 and §13.4 — Confirmed.)*

| # | Source | Location in this repository | Role |
|---|---|---|---|
| 1 | Claim File Design Document v1.3 (9 Nov 2026), including D1 Adjudicator Dashboard (DEV) | `docs/existing-docs/design-approval/DecisionInsights-Claim-File-Design-Document.pdf` | **Wins for look and behaviour** |
| 1 | Wireframes and screenshots | `docs/existing-docs/design-approval/wireframes/`, `.../screenshots/` | Visual reference |
| 2 | Approved HTML prototype | `poc-reference/` (`claim-file-process-new.html`, `adjudicator-dashboard.html`, `ai-analysis-lab.html`, `css/`, `js/`) | Source of truth after the design documents |
| 3 | Decision Insight Reading Guide (9 Nov 2026) | `docs/existing-docs/design-approval/Decision_Insight_Reading_Guide.html` / `.pdf` | Where each screen value comes from; backend design gaps |
| 4 | Adjudicator Frontend Technical Specification v0.1 (9 Oct 2026) | `docs/DecisionInsight-Frontend-Technical-Specification-v0.1.pdf` | **Wins for architecture and security** where the design documents are silent. Outdated in places ([02 §9.1](02-prd.md#91-technical-specification-v01-vs-design-document-v13)) |
| — | DecisionInsights PRD v0.1 (20 Nov 2026) | `docs/existing-docs/prd/DecisionInsights-PRD.pdf` | Consolidates the above. Basis of [02](02-prd.md) |

**Precedence:**
1. Where the sources disagree, the **design document** wins for look and behaviour, then the **approved prototype**.
2. The **technical specification** wins for architecture and security where the design documents are silent.
3. The PRD records the user decisions that supersede the specification:
   - no Redux
   - JWT sign-in now
   - Send · Call · Skip
   - 48-hour deadline
   - Submit per issue and Complete

**The original sources are never edited.** These documents (01–11) are the working set; when a source changes, these documents are updated (see the `documentation-maintenance` skill).

## 8. Responsibilities

### 8.1 Frontend team (React + TypeScript)

- Build every in-scope screen at visual and functional parity ([02](02-prd.md), [03](03-ui-workflow.md)).
- The API layer, the mocks for endpoints not yet delivered, the client-side validation and the display rules ([04](04-technical-architecture.md), [06](06-api-contracts.md), [07](07-data-models.md)).
- Accessibility to WCAG 2.2 AA and the frontend share of the FedRAMP controls ([11](11-compliance-requirements-mapping.md)).
- Tests and evidence ([09](09-testing-strategy.md)).

### 8.2 Backend developer (Python adjudicator API / BFF)

- The adjudicator API (`/api/v1/adjudicator`) that shapes data for the screens from the InsightPackage and agency data (Spec §5, PRD §8.5).
- **Server-side state:**
  - the reflection-question status
  - deadlines and call windows
  - the decision lock (`decisionLocked`)
  - decision drafts, submissions and the determination
- Authorization: the adjudicator role and assigned claims only.
- The audit log of every state-changing action.
- Document storage and scanning.
- Confirm or correct every endpoint marked Proposed ([06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer)).

### 8.3 NHES / NH DoIT / Symbiosys

- Product decisions and the open questions owned by NHES (Section 10).
- The approved determination templates, including the appeal-rights notice (`Q8`).
- The identity provider, hosting and its FedRAMP status (`Q3`, `Q17`, `Q32`).
- Sign-off of the visual parity, UAT and compliance evidence.

## 9. Assumptions and risks

### 9.1 Assumptions

| ID | Assumption | Source | Status |
|---|---|---|---|
| A1 | A claim reaches an adjudicator's queue only after the claimant certifies it and the InsightPackage exists | PRD §13.1, Spec §9 | Assumption |
| A2 | Claims are assigned by the backend; assignment is out of scope for this frontend | PRD §13.1 | Assumption |
| A3 | One adjudicator works a claim at a time; draft `If-Match` versioning prevents silent overwrites | PRD §13.1 | Assumption |
| A4 | The approved prototype, design documents and screenshots are the visual source of truth | PRD §13.1 | Assumption |
| A5 | The sample claimant (Paul Nader, week ending 08/08/2026) and every name in the prototype are fictional | RG ("synthetic, made up for illustration") | Assumption |
| A6 | The DecisionInsights React app is a separate application from ClaimInsights and deploys on its own origin. It is built in `webapp/` in this repository (`decisioninsights-development`) | Spec §3.1, §9 item 1; `Q27` answered | Confirmed (location) / Assumption (origin) |
| A7 | The agency time zone is America/New_York; dates show as MM/DD/YYYY with 12-hour time | PRD §8.1, Spec §4.4 | Assumption |
| A8 | The only issue areas in this phase are Able To Work, Available For Work and Work Refusal; the UI handles any number the package raises | PRD Appendix B, Spec §4.3.3 | Assumption |
| A9 | Development starts against the MSW mocks and switches each resource to the Python API as it is delivered | PRD §4.4, §8.5 | Assumption |
| A10 | Until NHES answers `Q1`: the Dashboard is built fully (it is needed for testing), and **Claim Adjudication opens the first not-completed claim** in the adjudicator's queue | Working default, 30 Nov 2026 (no owner preference given) | Assumption |
| A11 | Until `Q30` is answered: the main mock claim is **internally consistent** (the prototype's contradictions are fixed). The "documents dated before the injury" case is kept as one named test scenario (`date-anomaly`), because the Analysis is designed to flag it ([09 §4.2](09-testing-strategy.md#42-negative-and-edge-paths), N24) | Working default, 30 Nov 2026 (no owner preference given) | Assumption |
| A12 | The NHES and backend questions are built with the documented defaults per milestone ([10 §3](10-development-roadmap.md#3-dependencies-on-open-questions)), labelled Assumption, and sent to their owners in parallel ([§10.5](#105-questions-to-send)). Nothing based on a default is final until the owner answers | Working default, 30 Nov 2026 (no owner preference given) | Assumption |

### 9.2 Risks

| ID | Risk | Impact | Mitigation |
|---|---|---|---|
| R1 | Backend endpoints arrive late or change shape | Frontend blocked or reworked | One module and mapper per resource; per-resource mock switch ([04 §8](04-technical-architecture.md#8-mock-strategy)) |
| R2 | Specification v0.1 and design v1.3 disagree | Confusion, rework | Conflict table ([02 §9.1](02-prd.md#91-technical-specification-v01-vs-design-document-v13)); update the specification after sign-off (`Q26`) |
| R3 | Analysis trace data not available from the package | Analysis tab cannot ship as designed | Agree the analysis endpoint early (`Q11`) |
| R4 | The backend design differs from the screens: lock, per-issue decisions, Clear, deadlines (RG) | Screens cannot be wired as designed | `Q20`–`Q24`; mocks follow the screens until decided |
| R5 | shadcn defaults leak into the UI | Visual parity fails | Token-only theming; visual regression tests (`DI-UI-10`) |
| R6 | Automation bias: staff accept the AI by default | Due-process and quality risk | Explicit Submit per issue; required reasoning on change; override monitoring (PRD §10.6) |
| R7 | The hover-heavy UI fails keyboard and screen-reader users | Accessibility failure | Focus equivalents for every hover ([11 §3](11-compliance-requirements-mapping.md#3-w3c--accessibility-wcag-22-level-aa)); manual assistive-technology testing |
| R8 | Hosting is not FedRAMP-aligned | Cannot go live | Decide hosting early (`Q17`, `Q32`) |
| R9 | Mock data uses fixed August-2026 dates, so the default "last 30 days" filter shows an empty queue (as in the prototype) | Demos and tests look broken | Mock dates relative to today ([09 §3](09-testing-strategy.md#3-test-data)) |
| R10 | The reflection API shared with ClaimInsights has no agreed owner | The Send to Claimant path cannot be finished | `Q13`, `Q31` |

## 10. Master list of open questions

### 10.1 From the PRD (§13.3)

| # | Question | Owner | Affects |
|---|---|---|---|
| Q1 | Does the Dashboard ship to production, or is it replaced by the agency queue? What does Claim Adjudication open (the next claim in the queue)? *Working default: A10* | NHES | D1, `DI-FR-DB-11` |
| Q2 | **Answered** (§10.4): "DecisionInsights". *Was:* product name on screens — "DecisionInsights" (design) or "Decision Insight" (specification)? | NHES (answered by the project owner) | `DI-FR-SH-11` |
| Q3 | JWT token lifetimes and idle timeout for the POC; the agency IdP, role claim and MFA for MVP | Backend / NHES security | `DI-FR-LG-*` |
| Q4 | Adjudication Readiness formula (facts, documents, questions per issue) | NHES / Backend | `DI-FR-OV-05` |
| Q5 | Response deadline (48 h), call window (2 business days) and the call attempt limit (2): confirm, and confirm that state holidays are skipped | NHES | `DI-FR-RQ-09`…`-17` |
| Q6 | Do open High-severity flags block Complete, or only warn? | NHES | `DI-FR-CP-08` |
| Q7 | Final sub-type list per issue, and the decision options (Allow, Deny, Clear / Not Applicable) | NHES | `DI-FR-DC-*`, `DI-FR-HI-07` |
| Q8 | Approved determination text templates, including the appeal-rights notice | NHES legal | `DI-FR-DC-13` |
| Q9 | Standard "message left" wording for missed calls | NHES | `DI-FR-RQ-12` |
| Q10 | Maximum reflection rounds (the specification proposes 2) | NHES | `DI-FR-RQ-*` |
| Q11 | Analysis endpoint: facts, findings, trace path and policy clause text | Backend | `DI-FR-AN-*` |
| Q12 | Show legal citations under Analysis? | NHES | `DI-FR-AN-12` |
| Q13 | Reflection API shared with ClaimInsights; the claimant notification channel; the "responses viewed" flag | Backend / NHES | `DI-FR-RQ-20`, `-22` |
| Q14 | A stored "final decision vs AI" value and adjudicator per week, for the Claimant History filters | Backend | `DI-FR-HI-09`, `-10` |
| Q15 | Is the read-only previous-week view in scope for the POC? | NHES | `DI-FR-HI-14` |
| Q16 | Download from the document viewer: allowed, or view only? | NHES security | `DI-FR-DV-06` |
| Q17 | Hosting platform and its FedRAMP / GovRAMP status | NHES / DoIT | [04 §15](04-technical-architecture.md#15-compliance-and-standards) |
| Q18 | Retention periods for decisions, notes, contact attempts and audit logs | NHES legal | [07 §9](07-data-models.md#9-data-protection-privacy-and-records-retention) |
| Q19 | KPI baselines and targets (PRD §2) | NHES | [02 §1](02-prd.md#1-goals-and-success-metrics) |

### 10.2 Found during the prototype and document analysis

| # | Question | Source | Owner | Affects |
|---|---|---|---|---|
| Q20 | The backend design has **no adjudication lock** (RG screen 6 #9). Will the server compute `decisionLocked` as in the PRD §6.7 table? | RG | Backend | `DI-FR-SH-07`, `DI-FR-RQ-21` |
| Q21 | The backend design records **one decision per claim** (Allow, Deny, Return for information, Refer) with **no Clear** (RG screen 8 #3). The screens decide **per issue**, with Clear. Which model is final? Linked to `Q7` and the RG's decisions 2 and 3 | RG | NHES / Backend | `DI-FR-DC-*`, `DI-FR-CP-*`, `DI-FR-HI-07` |
| Q22 | Reflection follow-up **expiry**: the screens use a 48-hour response deadline and a 2-business-day call window, but the backend design expires a follow-up after **7 days** (RG screen 6 #2). Which is right? Linked to `Q5` | RG | NHES / Backend | `DI-FR-RQ-09`…`-17` |
| Q23 | The backend design needs a **fact code** with every reflection question, but **Add question** sends text only (RG screen 6 #6). How is an adjudicator question linked to a fact? | RG | Backend | `DI-FR-RQ-06` |
| Q24 | **Conversation quality** and **Document quality** star ratings (Claim Insights and Claimant History) have **no data source** (RG screens 3 and 9). Provide a source, or hide them? | RG | NHES / Backend | `DI-FR-OV-03`, `DI-FR-HI-11`, `-13` |
| Q25 | How does **Send to Claimant** collect the answers: typed answers on the portal, or a short follow-up conversation? (RG "decision 1") | RG | NHES / Backend | `DI-FR-RQ-08`, `-22` |
| Q26 | Will the Technical Specification v0.1 be updated to match the PRD and design v1.3 (PRD §13.4)? Until then, these documents follow the PRD | PRD §13.4 | CG-VAK | All |
| Q27 | **Answered** (§10.4): the app is built in `webapp/` in this repository. *Was:* the specification names a separate repository `DecisionInsights-Frontend` with the app in `webapp/` (Spec §3.1). Is this repository that repository, and is `webapp/` approved? | Spec §3.1 | Project owner | [04 §5](04-technical-architecture.md#5-repository-and-folder-structure), `M0` |
| Q28 | **Answered** (§10.4): keep the desktop design; reflow is a documented exception, pending the accessibility lead's acceptance. *Was:* WCAG 2.2 **1.4.10 Reflow** asks for content to reflow at 320 CSS px, while the PRD targets 1024 px and up, and reflow at 1280 px with 200% zoom (PRD §10.1). Accept the PRD target with a documented exception, or design narrower layouts? | WCAG / PRD | Project owner / accessibility lead | `DI-UI-08`, `CMP-A11Y-09` |
| Q29 | **Answered** (§10.4): only the confirmed "Skip Questions" ships. *Was:* the prototype has **two** skip controls — the header "Skip Questions", which asks for confirmation, and a "Proceed without Reflection Questions" button in the How-to-proceed row, which applies at once. The design asks for confirmation | Prototype, Design §8 | Project owner | `DI-FR-RQ-16` |
| Q30 | Sample-data dates: the documents are dated 05/20/2026 although the injury was 08/03/2026, and the timeline dates differ from the documents ([02 §9.3](02-prd.md#93-sample-data-inconsistencies-in-the-prototype)). Are these deliberate test cases for the AI (the Analysis Lab flags them), or prototype errors? This affects the mock fixtures only. *Working default: A11* | Prototype, `ai-analysis-lab.html` | Project owner | [09 §3](09-testing-strategy.md#3-test-data) |
| Q31 | Who owns the shared reflection API contract between DecisionInsights and ClaimInsights (ClaimInsights docs have their own reflection proposal)? One contract must serve both apps | ClaimInsights PRD / this PRD | Backend / project owner | `DI-FR-RQ-22` |

### 10.3 Compliance questions

| # | Question | Owner | Affects |
|---|---|---|---|
| Q32 | FedRAMP authorization boundary and impact level (Moderate per the PRD), and which controls are inherited from the cloud service provider | Security / compliance team, DoIT | [11 §4–§5](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping) |
| Q33 | Accessibility evaluation method (W3C WCAG-EM) and who performs and signs the evaluation | Accessibility lead | [09 §11](09-testing-strategy.md#11-accessibility-test-requirements) |
| Q34 | Which security and accessibility test results are release gates, and who signs the evidence | Security team / project owner | [09 §13](09-testing-strategy.md#13-compliance-evidence) |
| Q35 | Does a FedRAMP control require any visible UI addition, such as a system use notification on sign-in (AC-8)? Any such change needs design approval | Security team / project owner | `DI-FR-LG-01`, [11 §4](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping) |

### 10.4 Decisions log

| Q | Decision | Decided by | Date | Recorded in |
|---|---|---|---|---|
| Q2 | Product name **"DecisionInsights"** on every screen. NHES may still change it; it is one text value | Project owner | 30 Nov 2026 | `DI-FR-SH-11`; [02 §9.2](02-prd.md#92-prototype-vs-design-and-prd); [03 §2.2](03-ui-workflow.md#22-sidebar-di-fr-sh-01) |
| Q27 | The React app is built **in this repository, in `webapp/`**, next to `docs/` and `poc-reference/` (the same layout as ClaimInsights). A later rename or move to `DecisionInsights-Frontend` is possible | Project owner | 30 Nov 2026 | [04 §5](04-technical-architecture.md#5-repository-and-folder-structure); A6; CLAUDE.md |
| Q28 | **Keep the approved desktop design** (1024 px and up; rail stacks below 1280 px). The WCAG 2.2 1.4.10 Reflow gap (320 CSS px) is recorded as a **documented exception** for the accessibility lead to accept. No narrower layouts are designed | Project owner (acceptance by the accessibility lead pending) | 30 Nov 2026 | `DI-UI-08`; [03 §16](03-ui-workflow.md#16-responsive-behaviour); `CMP-A11Y-09` |
| Q29 | **Only the header "Skip Questions" with confirmation ships.** The prototype's instant "Proceed without Reflection Questions" button is prototype-only | Project owner | 30 Nov 2026 | `DI-FR-RQ-16`; [03 §9.1](03-ui-workflow.md#91-card-and-question-preview), [§15](03-ui-workflow.md#15-prototype-only-behaviour-and-its-replacement) |
| — | **Build page by page:** Sign in, Dashboard, then the Claim file section by section. Shared pieces are built inside the first page that needs them (M1 and M2 withdrawn, folded into M3+). Each page is reviewed side by side with the prototype; the next page starts after the project owner's OK | Project owner | 30 Nov 2026 | [10 §2](10-development-roadmap.md#2-milestones-poc-phase) |
| — | **Mocks:** service-level mocks in the browser and MSW only in tests (the ClaimInsights approach), so no mock code or service worker reaches production. Approved with the page-by-page plan | Project owner | 30 Nov 2026 | [04 §8.2](04-technical-architecture.md#82-location-and-design) |
| — | **No Demo accounts panel** on the sign-in page, not even in development builds. The prototype's demo accounts still work with the mocked sign-in when typed in | Project owner (M3 review) | 1 Dec 2026 | `DI-FR-LG-08` withdrawn ([02 §4.2](02-prd.md#42-sign-in-login)); [03 §3.4](03-ui-workflow.md#34-as-built-m3-1-dec-2026) |
| `Q11` (working answer) | **Build the Analysis tab on a PLACEHOLDER** built from the prototype's Analysis sample (`js/ai-analysis-brief.js`), marked PLACEHOLDER, until the backend confirms the analysis endpoint and the policy clause lookup. Policies come inside the analysis response, so no lookup path is invented. `Q11` itself stays open with the backend developer | Project owner (M7 plan) | 1 Dec 2026 | [06 §4.4](06-api-contracts.md#44-analysis); [03 §8.3](03-ui-workflow.md#83-as-built-m7-1-dec-2026) |
| — | **M8 is reviewed in three parts:** 8a the right rail, 8b the Claimant History drawer (with the previous-week view), 8c the document viewer; each is planned, built, compared and merged on its own. **The document viewer has no design:** its look is proposed from the prototype's tokens and the drawer / dialog style, and approved in the 8c review | Project owner (M8 plan) | 1 Dec 2026 | [10 §2](10-development-roadmap.md#2-milestones-poc-phase); [03 §14.1](03-ui-workflow.md#141-document-viewer-new) |
| `Q15` (working answer) | **Build the read-only previous-week view behind a switch** (`VITE_FEATURE_PREVIOUS_WEEK_VIEW`): on in development so it can be reviewed, off in UAT and production until NHES answers `Q15`; while it is off, the View links in Claimant History are hidden. `Q15` stays open with NHES | Project owner (M8b plan) | 1 Dec 2026 | [03 §13.1](03-ui-workflow.md#131-as-built-m8b-1-dec-2026); [04 §8.3](04-technical-architecture.md#83-switching-from-mocks-to-the-python-api) |
| — (M9 plan) | **M9 is reviewed in two parts:** **9a** the Decision section frame, the Reflection Questions preview, Send to Claimant with the countdown, Skip, the automatic close, View Responses with NEW, and the lock; **9b** Call Claimant | Project owner | 2 Dec 2026 | [10 §2](10-development-roadmap.md), [03 §9.6](03-ui-workflow.md#96-as-built-m9a-2-dec-2026) |
| — (M9 plan) | **The Decision rows are shown in M9, locked:** the three issue rows, Adjudicator Notes and Complete appear as designed, faded and unavailable while the decision is locked; their actions (Accept, Submit, Complete) come in M10 | Project owner | 2 Dec 2026 | [03 §9.6](03-ui-workflow.md#96-as-built-m9a-2-dec-2026) |
| — (M9 plan) | **The mock claimant answers on its own** 1 minute after Send to Claimant in development (`VITE_MOCK_REFLECTION_REPLY_MS`; 0 = never answers, to see the countdown). Mock only; in production the answer comes from ClaimInsights through the shared reflection API (`Q31`) | Project owner | 2 Dec 2026 | [04 §8.3](04-technical-architecture.md#83-switching-from-mocks-to-the-python-api) |
| — (M10 plan) | **M10 is reviewed in two parts:** **10a** the decision for each issue (Accept cards, reasoning, determination text, Submit per issue, autosave); **10b** Adjudicator Notes, Complete, the read-only completed claim and the golden path | Project owner | 2 Dec 2026 | [03 §10.4](03-ui-workflow.md#104-as-built-m10a-2-dec-2026); [10 §3](10-development-roadmap.md) |
| — (M10b plan) | **A completed claim is read-only as a whole**, right after Complete and on every later visit: besides the Decision section, Resolve on flags and every note box (the rail and the issue Notes tabs) are gone; everything can still be read. The design picture `26a` still shows the rail's note box after Complete; this decision replaces it | Project owner | 2 Dec 2026 | `DI-FR-CP-07`; [03 §11.1](03-ui-workflow.md#111-as-built-m10b-2-dec-2026) |
| `Q6` (working answer) | **Open High-severity flags warn in the Complete confirmation but do not block it** (the A-list answer "a warning only"), until NHES answers `Q6` | Project owner (M10b plan) | 2 Dec 2026 | `DI-FR-CP-08`; [03 §11.1](03-ui-workflow.md#111-as-built-m10b-2-dec-2026) |

### 10.5 Questions to send

A plain-language list to send to each owner. It says what we have assumed in the meantime, so nobody is blocked. When an answer comes back, record it with the `documentation-maintenance` skill.

**To NHES (product owner / adjudication lead):**

| Q | Please tell us | What we assume until then | Why it matters |
|---|---|---|---|
| Q1 | Will the Dashboard be used in production, or replaced by your own queue? What should "Claim Adjudication" open? | A10: built fully; opens the first not-completed claim | Decides whether the Dashboard ships |
| Q4 | How should Adjudication Readiness be calculated? | The PRD formula: the average of facts, documents and questions per issue | The % adjudicators see on every claim |
| Q5 | Confirm a 48-hour reply deadline, a call-back window of 2 business days and 2 call attempts. Are state holidays skipped? | Yes as written; holidays not skipped | When a claim unlocks automatically |
| Q6 | Should open High-severity flags block Complete, or only show a warning? | A warning only | Whether Complete can be pressed |
| Q7 | The final list of sub-types per issue, and the decision options (Allow, Deny, Clear / Not Applicable) | The prototype's sample list; Allow / Deny / Clear | The dropdowns on every decision |
| Q8 | The approved determination text templates, including the appeal-rights notice | The AI-suggested text only | The legal text sent to the claimant |
| Q9 | The exact "message left" wording for missed calls | The prototype wording | What the adjudicator confirms they said |
| Q10 | The maximum number of reflection-question rounds | 2 (initial + one follow-up) | How many times questions can be sent |
| Q12 | Should legal citations be shown under Analysis? | No | An optional part of the Analysis tab |
| Q15 | Is the read-only "previous week" view needed now? | Built behind a switch, off by default | The History drawer's View link |
| Q16 | May adjudicators download documents, or only view them? | View only | The document viewer |
| Q19 | Baselines and targets for the success measures | None set | How success is measured |
| Q21 | One decision per issue (as on the screens) or one per claim (as in the backend design)? Is "Clear" a real outcome? | Per issue, with Clear | The whole Decision section |
| Q22 | Reply deadline: 48 hours (screens) or 7 days (backend design)? | 48 hours | When the lock lifts |
| Q24 | Is there a source for the conversation and document quality stars, or should they be hidden? | Shown from sample data | Two rows on the Overview and History |
| Q25 | How should claimants answer reflection questions: typed answers on the portal, or a short follow-up chat? | Typed answers on the portal | The link with ClaimInsights |
| Q30 | Are the date contradictions in the sample claim deliberate test cases, or errors? | A11: fixed, except one named test case | Only our test data |

**To the backend developer:**

| Q / gap | Please tell us | What we assume until then |
|---|---|---|
| Q3 | Token lifetimes, the idle timeout and the role claim name | 15-minute access token; 15-minute idle |
| Q11 | The Analysis endpoint and the policy-clause lookup (shapes) | A placeholder built from the Analysis Lab sample |
| Q13, Q31 | Who owns the reflection API shared with ClaimInsights; the "responses viewed" flag | The PRD §8.5 proposal |
| Q14 | A stored "final decision vs AI" value per week, for the History filters | Mocked |
| Q20 | Will the server compute the decision lock as in the PRD table? | Yes, as the PRD describes |
| Q23 | How an adjudicator's own question is linked to a fact code | Text only |
| G1–G13 | The gaps listed in [06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer) | The documented proposals, labelled PROVISIONAL / PLACEHOLDER |

**To the security / compliance team and the accessibility lead:**

| Q | Please tell us |
|---|---|
| Q17 | The hosting platform and its FedRAMP / GovRAMP status |
| Q18 | Retention periods for decisions, notes, contact attempts and audit logs |
| Q28 | Do you accept the reflow exception (desktop only, 1024 px and up)? |
| Q32 | The authorization boundary, impact level and inherited controls |
| Q33 | The accessibility evaluation method, and who signs it |
| Q34 | Which test results are release gates, and who signs the evidence |
| Q35 | Does any control need a visible change on screen (for example a sign-in notice)? |

## 11. Glossary

*(PRD Appendix B, plus terms used in these documents.)*

| Term | Meaning |
|---|---|
| UI | Unemployment insurance (in the PRD; "interface" is spelled out) |
| NHES | New Hampshire Employment Security, the state UI agency |
| DoIT | New Hampshire Department of Information Technology |
| Adjudicator | NHES merit staff member who decides eligibility issues |
| Claim file | The DecisionInsights page for one flagged claim week |
| Issue | An eligibility question for the week: Able To Work, Available For Work, Work Refusal |
| Sub type | The specific reason within an issue, e.g. "Illness or Injury"; "No issue" when the claimant answer and AI finding match |
| AI Recommendation | The AI's suggested decision, sub type and confidence; never a determination |
| Override | The adjudicator changed the AI sub type or decision |
| Determination text | The formal text sent to the claimant explaining the decision |
| Reflection questions | Follow-up questions sent to, or asked of, the claimant before the decision |
| Adjudication lock | Decision controls disabled until the reflection-question step is complete |
| Notice centre | The one-line message area in the top bar |
| Attention Required flag | An evidence gap, conflict or discrepancy to resolve or mark as needing no resolution |
| Adjudication Readiness | A percentage showing how complete the facts, documents and answers are |
| Trace path | Fact → claimant's words → document extract → policy clause behind an AI finding |
| BYE | Benefit Year Ending, the end date of a benefit year |
| InsightPackage | The certified output the backend builds for the adjudicator |
| BFF | Backend-for-Frontend: the adjudicator API (`/api/v1/adjudicator`) that shapes data for the screens |
| JWT / OIDC / SSO | JSON Web Token; OpenID Connect; single sign-on |
| MSW | Mock Service Worker, the library that answers API calls with mock data during development and tests |
| DEV page | A development-environment page used for testing, not part of the client workflow |
| MoSCoW | Must, Should, Could, Won't priority scheme |
| FedRAMP | US federal cloud security program; its baseline controls come from the NIST SP 800-53 Rev. 5 catalog |
| WCAG 2.2 AA | W3C Web Content Accessibility Guidelines 2.2, Level AA |

## 12. Compliance and standards summary

*(Full mapping: [11](11-compliance-requirements-mapping.md).)*

- **Compliance scope is FedRAMP and W3C standards only** (project owner decision, 30 Nov 2026), matching ClaimInsights.
  - **W3C:** WCAG 2.2 Level AA as the accessibility target, plus WAI-ARIA 1.2 / APG patterns and valid HTML. This exceeds the PRD's required WCAG 2.1 AA and matches its WCAG 2.2 AA target.
  - **FedRAMP:** the security framework; Moderate per the PRD, with the final level set by the approved hosting (`Q17`, `Q32`). Its baseline controls come from the NIST SP 800-53 Rev. 5 catalog, which is referenced **only** as FedRAMP's control catalog.
- **The PRD §10 lists further standards.** These are **out of the documented compliance scope** unless the project owner approves a change:
  - Section 508
  - ADA Title II
  - NIST CSF 2.0
  - FIPS 140-3 as a separate standard (it remains required through FedRAMP SC-13)
  - OWASP ASVS / Top 10
  - NIST SP 800-63-4
  - 20 CFR Part 603
  - NH RSAs and NH policies
  - DOL program rules
  - NIST AI RMF
- **The PRD's product rules stay as product requirements**, not compliance standards ([02 §7.3](02-prd.md#73-product-rules-kept-from-the-source-prd-not-compliance-standards)):
  - the AI never decides
  - overrides are recorded
  - only the last four SSN digits reach the browser
  - no PII in URLs or browser storage
  - the claimant never sees the AI output
- **No document in this set claims compliance.** Compliance is shown only by the evidence in [11 §6](11-compliance-requirements-mapping.md#6-evidence-log), accepted by the security / compliance team and the accessibility lead.
