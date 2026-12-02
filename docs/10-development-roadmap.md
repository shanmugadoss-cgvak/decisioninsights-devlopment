# 10 — Development Roadmap

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims (frontend) |
| **Document** | Build order, milestones, dependencies, Definition of Done, risks and sign-off points |
| **Version** | 1.7 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (30 Nov 2026): `Q27`, `Q2`, `Q28`, `Q29` answered — M0 no longer blocked by the repository decision; working defaults A10–A12 applied · 0.3 (30 Nov 2026): M0 project setup done (except the docs review sign-off) · 0.4 (1 Dec 2026): page-by-page build order (project owner decision, 30 Nov 2026) — M1 and M2 withdrawn and folded into M3+; M3 Sign in built, awaiting review · 0.5 (1 Dec 2026): M3 — Demo accounts panel removed at the review (project owner) · 0.6 (1 Dec 2026): M3 approved and merged; M4 Dashboard built, awaiting review · 0.7 (1 Dec 2026): M4 done; M5 reviewed in two parts (5a, 5b); 5a built, awaiting review · 0.8 (1 Dec 2026): M5a approved and merged; M5b built, awaiting review · 0.9 (1 Dec 2026): M5 complete (5b approved and merged); M6 built, awaiting review · 1.0 (1 Dec 2026): M6 approved and merged; M7 built on the accepted PLACEHOLDER, awaiting review · 1.1 (1 Dec 2026): M7 approved and merged; M8 split into 8a / 8b / 8c; 8a built, awaiting review · 1.2 (1 Dec 2026): M8a approved and merged; 8b built, awaiting review · 1.3 (2 Dec 2026): M8b approved and merged; 8c built, awaiting review (M8 complete with it) · 1.4 (2 Dec 2026): M8c approved and merged; M9 in two parts, 9a built · 1.5 (2 Dec 2026): M9a approved and merged; M9b Call Claimant built, awaiting review · 1.6 (2 Dec 2026): M9b approved and merged; M10 reviewed in two parts, 10a built · 1.7 (2 Dec 2026): M10a approved and merged; M10b built, awaiting review |
| **Date** | 1 December 2026 |
| **Status** | Draft for review |
| **Based on** | PRD v0.1 §4.4, §13, §14; Frontend Technical Specification v0.1 §8 (delivery approach); documents 01–09 |
| **Related documents** | [01 Overview](01-project-overview.md) (open questions) · [09 Testing Strategy](09-testing-strategy.md) |

> **In plain words**
>
> This is the **order in which we build** the app. After the project setup (M0) we build **one page at a time**: Sign in, then the Dashboard, then the Claim file section by section. The shared pieces (design values, buttons, fields, the data and mock layer) are built inside the first page that needs them, and reused by later pages.
>
> After each page you review it side by side with the approved prototype. The next page starts only after your OK.
>
> Each milestone ends with a demo against the approved prototype.
>
> Calendar dates and effort estimates are **not** given here, because the team size and backend timing are not known yet (TBD). The roadmap shows which open questions must be answered before each milestone can finish.
>
> **What to review:** the order of milestones, and the sign-off points in Section 7 — those are the moments you (or the NHES product owner) will be asked to approve.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

---

## 1. Phases

*(PRD §4.4 — Confirmed.)*

| Phase | Content |
|---|---|
| **POC (React)** | All in-scope screens at visual and functional parity; wired to the Python API; MSW mocks only for endpoints not yet delivered; JWT sign-in |
| **MVP** | Agency SSO (OIDC) with MFA; hardened security; full accessibility audit; production hosting; agency data feeds |
| **Later** | Quality-reviewer read-only role; supervisor queue tools; legal citations in Analysis; further languages for claimant-facing determination text |

The Spec §8 delivery approach, which this roadmap follows:
1. Foundation
2. Dashboard
3. Claim File, read side
4. Claim File, write side
5. Hardening

The frontend is built against the mocks while the BFF is built in parallel.

## 2. Milestones (POC phase)

*(Milestone split is Proposed. The page-by-page order is a project owner decision of 30 Nov 2026.)*

**How each page is delivered (project owner decision, 30 Nov 2026):**
1. The page is built on its own branch (`feature/m<n>-…`) with the shared pieces it needs.
2. All checks run ([09 §1](09-testing-strategy.md#1-test-levels-and-tools)), and the page is shown side by side with the prototype in the browser.
3. It is committed locally (never pushed unless asked).
4. **The next page starts only after the project owner's OK**; the branch is merged into `main` after that OK.

**Page order:** M3 Sign in → M4 Dashboard → M5 Claim file layout, top bar and Overview → M6 Eligibility Recommendation → M7 Analysis → M8 Right rail, Claimant History and document viewer → M9 Reflection Questions → M10 Decision and Complete.

| # | Milestone | Content | Requirements | Done when |
|---|---|---|---|---|
| M0 | Project setup and docs sign-off | `webapp/` in this repository (`Q27`, decided); scaffold (Vite, React, TS strict, ESLint, Prettier, Husky, Vitest, Playwright); pinned versions; CI; CLAUDE.md commands; docs 01–11 reviewed | — | Empty app builds, lints and tests in CI. **Status: setup done 30 Nov 2026** (all checks pass locally; CI runs once pushed). **Open:** your review sign-off of docs 01–11 |
| ~~M1~~ | ~~Foundation: tokens and building blocks~~ | **Withdrawn in v0.4 — folded into M3+.** Each page brings the tokens, primitives and layout it needs: the login tokens and Button, fields and Dialog at M3; the app shell and sidebar at M4; the claim-file palette at M5 | `DI-UI-02`…`-07`, `DI-FR-SH-01` (now met page by page) | — |
| ~~M2~~ | ~~API and mock layer~~ | **Withdrawn in v0.4 — folded into M3+.** The axios client, `AppError`, the `api` registry and the mock layer were built at M3 for the `auth` resource; each later page adds its resources, mocks, fixtures and scenarios | [06](06-api-contracts.md), [07](07-data-models.md) | Each page: its endpoints mocked, its scenarios run, no mock code in the production build |
| M3 | Sign in and session | `/login` (no Demo accounts panel, owner decision 1 Dec 2026), `AuthProvider` (JWT), guards, `/forbidden`, idle timeout, sign-out. **Plus the shared pieces it needs:** Tailwind theme from the tokens; Button, TextField, PasswordField, Dialog; the API client and `auth` module; the mock layer | `DI-FR-LG-*`, `DI-FR-SH-09` | N1–N5 pass. **Status: done — approved by the project owner and merged into `main`, 1 Dec 2026.** N1–N5 pass (N4's sign-out after a failed refresh was completed at M4) |
| M4 | Dashboard (DEV) | Header, cards, search, filters, tabs, table, sort, pin, pagination, drawer, URL state. **Plus the shared pieces it needs:** TanStack Query; app shell and sidebar; search box, filter fields, tabs, pagination, drawer (sheet), toast, error state, skeletons; date formats in the agency time zone; the `queue` API module and mocks; a temporary claim page until M5 | `DI-FR-DB-*`, `DI-FR-SH-01`, `-06`, `-08`, `-09` | D1 visual parity; Dashboard E2E. **Status: done — approved by the project owner, merged into `main` and pushed, 1 Dec 2026** ([03 §4.5](03-ui-workflow.md#45-as-built-m4-1-dec-2026)) |
| M5 | Claim file shell and Overview | `ClaimFileLayout`, `ClaimHeader`, `NoticeCentre`, Overview summary, readiness, Attention Required, Conversation / Documents / Conclusion tabs | `DI-FR-SH-02`…`-08`, `DI-FR-OV-*` | Overview states match Design §5a. **Reviewed in two parts** (project owner, 1 Dec 2026): **5a** layout, top bar, notice centre, Overview summary — **approved and merged, 1 Dec 2026** ([03 §6.7](03-ui-workflow.md#67-as-built-m5a-1-dec-2026)); **5b** the Conversation, Documents and Conclusion tabs — **approved and merged, 1 Dec 2026** ([03 §6.8](03-ui-workflow.md#68-as-built-m5b-1-dec-2026)) |
| M6 | Eligibility Recommendation | Issue rows, pills and rule; Facts, Conversation, Documents, Conclusion, Notes tabs | `DI-FR-EL-*` | Design §5b parity; rule unit tests. **Approved and merged, 1 Dec 2026** ([03 §7.3](03-ui-workflow.md#73-as-built-m6-1-dec-2026)) |
| M7 | Analysis tab and trace drawer | Briefing, facts, findings, trace drawer, ◎ selection, trace path | `DI-FR-AN-*` | Needs `Q11` answered or a PLACEHOLDER fixture accepted — **PLACEHOLDER accepted** (project owner, 1 Dec 2026). **Approved and merged, 1 Dec 2026** ([03 §8.3](03-ui-workflow.md#83-as-built-m7-1-dec-2026)) |
| M8 | Right rail, Claimant History, document viewer | Timeline, Evidence Gap, Reflection widget, Notes; history drawer and filters; document viewer | `DI-FR-RL-*`, `DI-FR-HI-*`, `DI-FR-DV-*` | Design §5e–§5f parity. **Reviewed in three parts** (project owner, 1 Dec 2026): **8a** the right rail — **approved and merged, 1 Dec 2026** ([03 §12.1](03-ui-workflow.md#121-as-built-m8a-1-dec-2026)); **8b** Claimant History and the previous-week view (behind a switch, `Q15`) — **approved and merged, 1 Dec 2026** ([03 §13.1](03-ui-workflow.md#131-as-built-m8b-1-dec-2026)); **8c** the document viewer (look proposed, then reviewed) — **approved and merged, 2 Dec 2026**; M8 is complete ([03 §14.3](03-ui-workflow.md#143-document-viewer-as-built-m8c-2-dec-2026)) |
| M9 | Reflection Questions workflow | Preview, Send, Call (attempts, message left, Save Responses), Skip, countdown, auto-close, View Responses + NEW, lock | `DI-FR-RQ-*`, `DI-FR-SH-07` | N6–N11, N22 pass; lock table tests. **Reviewed in two parts** (project owner, 2 Dec 2026): **9a** the Decision frame (rows, notes and Complete shown locked; their actions in M10), preview, Send to Claimant with the countdown, Skip, the automatic close, View Responses with NEW and the lock — **approved and merged, 2 Dec 2026** ([03 §9.6](03-ui-workflow.md#96-as-built-m9a-2-dec-2026)); N9, N10, N11 (reflection part) and N22 pass. **9b** Call Claimant — **approved and merged, 2 Dec 2026** ([03 §9.7](03-ui-workflow.md#97-as-built-m9b-2-dec-2026)); N6, N7 and N8 pass |
| M10 | Decision per issue and Complete | Accept cards, overrides, reasoning, determination text, Submit per issue, autosave, Complete, read-only | `DI-FR-DC-*`, `DI-FR-CP-*` | N12–N16 pass; the golden path passes on mocks. **Reviewed in two parts** (project owner, 2 Dec 2026): **10a** the decision for each issue (Accept cards, overrides, reasoning, determination text, Submit per issue, autosave) — **approved and merged, 2 Dec 2026** ([03 §10.4](03-ui-workflow.md#104-as-built-m10a-2-dec-2026)); N12 and N13 pass. **10b** Adjudicator Notes, Complete, the read-only completed claim and the golden path — **built 2 Dec 2026 on `feature/m10b-complete`, awaiting review** ([03 §11.1](03-ui-workflow.md#111-as-built-m10b-2-dec-2026)); N14, N15, N16 and the golden path pass on the mocks |
| M11 | Hardening | Full accessibility pass (manual matrix, screen readers), performance budget, security tests, visual parity for every state, traceability table | `DI-UI-*`, `DI-NFR-*`, `DI-CMP-*` | Release criteria 1, 2, 6–9 met on mocks |
| M12 | Real API integration | Switch each resource from mock to the Python BFF as delivered; contract validation; golden path against the real API | [06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer) | Release criteria 3–5 met against the real API |
| M13 | UAT | UAT environment; NHES product owner and adjudication lead sign-off | PRD §14.10 | UAT signed |

## 3. Dependencies on open questions

| Milestone | Must be answered to finish | Can start with an assumption |
|---|---|---|
| M0 | None — `Q27` answered (the app goes in `webapp/` here) | — |
| M3 | `Q3` (token lifetimes, idle) | 15-minute access token, 15-minute idle, sign-out 2 minutes after the warning |
| M4 | `Q1` (Dashboard in production? Claim Adjudication target) | A10: open the first not-completed claim |
| M5 | `Q4` (readiness formula), `Q24` (quality ratings), `Q6` | PRD formula; ratings shown from mock data; token names for the claim-file palette (Proposed) |
| M7 | `Q11` (analysis endpoint), `Q12` (citations) | PLACEHOLDER fixture from the Analysis Lab sample |
| M8 | `Q14` (final decision value), `Q15` (previous-week view), `Q16` (download) | View only; previous-week view behind a flag |
| M9 | `Q5`, `Q9`, `Q10`, `Q13`, `Q20`, `Q22`, `Q23`, `Q25`, `Q31` (shared reflection contract owner) (`Q29` answered: only the confirmed Skip) | 48 h / 2 business days / 2 attempts / 2 rounds |
| M10 | `Q7`, `Q8`, `Q21` (decision model, Clear, templates) | Per-issue Allow / Deny / Clear as designed |
| M11 | `Q33`, `Q34`, `Q35`; the accessibility lead's acceptance of the `Q28` reflow exception | Desktop-only (`Q28` answered), reflow recorded as a documented exception |
| M12 | All backend gaps in [06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer) | — |
| M13 | `Q19` (KPIs) — `Q2` answered: "DecisionInsights" | — |

## 4. Backend dependencies

| Needed for | Backend deliverable |
|---|---|
| M3 | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /me`, role claim |
| M4 | `GET /queue/summary`, `GET /queue`, pinned-claims |
| M5–M6 | `GET {claim}` (glance, readiness, issues, conclusion, timeline, evidence), conversation with fact lines, documents, flags + resolve, notes |
| M7 | Analysis endpoint and policy lookup (`Q11`) |
| M8 | Claimant history with filters; document content |
| M9 | Reflection state machine, deadlines, contact attempts, handled, proceed-without, responses-viewed, `decisionLocked`; the shared delivery to ClaimInsights |
| M10 | Decision draft (versioned), reasoning, accept, submit, determination (idempotent) |
| All | Audit logging; `X-Request-Id` tracing; security headers; error envelope |

## 5. Definition of Done

### 5.1 For each milestone

- [ ] Every requirement in scope is implemented and matches [03](03-ui-workflow.md) and the prototype.
- [ ] All states are present (loading, empty, error, offline, locked, read-only).
- [ ] Unit, component (with axe) and E2E tests pass; coverage ≥ 80% on the touched `features/` and `api/`.
- [ ] Visual parity is checked at 1440, 1280 and 1024 px; differences are reported.
- [ ] The accessibility and secure coding checklists ([08 §7–§8](08-coding-standards.md#7-accessibility-checklist-wcag-22-aa)) are ticked.
- [ ] Demonstrated against the approved prototype.
- [ ] Docs updated for any approved change; new questions are recorded in [01 §10](01-project-overview.md#10-master-list-of-open-questions).

### 5.2 For the POC phase

The release criteria in [02 §8](02-prd.md#8-release-and-acceptance-criteria) are met, and the compliance acceptance criteria `DI-CMP-01`…`-13` have evidence.

## 6. Risks and mitigations

See [01 §9.2](01-project-overview.md#92-risks) (`R1`–`R10`). The roadmap-specific risk is that late backend delivery (`R1`, `R4`) moves M12. Mitigation: M5–M11 complete on mocks, and resources switch one at a time.

## 7. Approval and sign-off points

| When | What is approved | By |
|---|---|---|
| Before M0 | Docs 01–11; starting development (the repository is decided, `Q27`) | Project owner |
| ~~End of M1~~ | ~~Tokens and building blocks look like the prototype~~ — Withdrawn in v0.4; covered by each page review | — |
| ~~End of M2~~ | ~~The mock contract~~ — Withdrawn in v0.4; each page's PROVISIONAL / PLACEHOLDER shapes go to the backend developer with that page | Backend developer |
| **End of every page (M3–M10)** | The page side by side with the prototype; OK to merge and start the next page | Project owner |
| End of M4, M6, M8, M10 | Screen demos against the prototype | Project owner |
| End of M9 | The reflection workflow and lock behaviour | Project owner / NHES |
| End of M11 | Accessibility evidence; security test evidence | Accessibility lead; security / compliance team |
| End of M12 | Integration against the real API | Backend developer, project owner |
| M13 | UAT | NHES product owner and adjudication lead |

## 8. MVP backlog (after the POC phase)

- Agency OIDC SSO with MFA, replacing the login form (`DI-FR-LG-07`, `Q3`).
- Agency data feeds: filed date, SSN last four, employer, amount, due date, timeline, history.
- Production hosting (`Q17`) and the FedRAMP authorization activities (`Q32`).
- Full accessibility evaluation (WCAG-EM, `Q33`).
- Decisions on the Dashboard in production (`Q1`) and the previous-week view (`Q15`).
- Later: the quality-reviewer read-only role, supervisor queue tools, legal citations (`Q12`), further languages.

## 9. Compliance activities by milestone

| Milestone | Activity | Mapping |
|---|---|---|
| M0 | CI with lint (`jsx-a11y`), type-check, tests; dependency and secret scanning | `CMP-FED-RA-5`, `SA-11` |
| M3 (incl. former M1, M2 work) | Memory token; refresh flow; idle timeout; sign-out clear. Schema-built requests; `X-Request-Id`; safe `AppError`; no-mocks build check. Focus ring and reduced motion for the sign-in components | `CMP-FED-AC-11`, `AC-12`, `IA-11`, `SC-23`, `SI-10`, `AU-3`, `SI-11`, `CM-7`; `CMP-A11Y-08`, `-15` |
| M3–M10 (former M1) | Token contrast measurement and target sizes, as each page adds its tokens and controls | `CMP-A11Y-03`, `-11` |
| M4–M10 | Per-component accessibility contracts; text-only rendering; storage and URL rules | `CMP-A11Y-*`, `CMP-FED-SC-28`, `AC-6` |
| M11 | Manual WCAG matrix, screen readers, HTML validation, header / CSP checks, SBOM | `CMP-A11Y-*`, `CMP-W3C-*`, `CMP-FED-SC-7`, `SR-3` |
| M12–M13 | Backend audit and authorization evidence; HOST attestations; evidence sign-off | `CMP-FED-AU-*`, `AC-3`, `HOST-*` (`Q34`) |
