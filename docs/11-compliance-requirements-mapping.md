# 11 — Compliance Requirements Mapping

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | Mapping of each compliance requirement to the affected application area, implementation approach, validation method and responsible party |
| **Version** | 0.3 — Draft |
| **Change log** | 0.1 (30 Nov 2026): document created; compliance scope FedRAMP + W3C only (project owner decision, 30 Nov 2026) · 0.2 (30 Nov 2026): `CMP-A11Y-09` reflow recorded as a documented exception (`Q28` answered by the project owner; the accessibility lead's acceptance is pending) · 0.3 (2 Dec 2026): evidence log — pdf.js version and settings (M8c) |
| **Date** | 30 November 2026 |
| **Status** | Draft for review — **security / compliance team and accessibility lead review required** |
| **Based on** | Project owner decision of 30 Nov 2026; PRD v0.1 §9–§10; Frontend Technical Specification v0.1 §6; documents 01–10 |
| **Related documents** | [02 PRD §7–§8](02-prd.md#7-standards-and-compliance) · [04 Architecture §15](04-technical-architecture.md#15-compliance-and-standards) · [08 Coding Standards §13](08-coding-standards.md#13-compliance-rules) · [09 Testing Strategy §11–§13](09-testing-strategy.md#11-accessibility-test-requirements) |

> **In plain words**
>
> The project follows **two** compliance frameworks:
> - **W3C standards** for accessibility and web quality — mainly **WCAG 2.2 Level AA**, so everyone, including people who use assistive technology, can use the app.
> - **FedRAMP** for security — the cloud security program whose requirements are a set of security controls (catalogued in NIST SP 800-53). The exact requirements depend on the **approved hosting environment and authorization boundary**, which are not decided yet.
>
> This document is the checklist that links each requirement to the part of the app it affects, how we meet it, how we prove it, and who is responsible. It does **not** claim the product is compliant; compliance is shown only by the evidence in Section 6.
>
> **What to review:** the accessibility lead checks §3; the security / compliance team checks §4–§5 and the items marked **Needs confirmation**.

---

## 1. How to read this document

### 1.1 Columns

| Column | Meaning |
|---|---|
| **ID** | Mapping ID (`CMP-…`), referenced from the PRD compliance acceptance criteria (`DI-CMP-…`, [02 §8.1](02-prd.md#81-compliance-acceptance-criteria)) and the test strategy |
| **Requirement** | What the standard asks, in summary |
| **Area** | Part of the application affected |
| **Implementation approach** | How the requirement is addressed (documents 03–10) |
| **Validation** | How it is shown to be met ([09](09-testing-strategy.md)) |
| **Resp.** | **FE** frontend team · **BE** backend developer · **HOST** FedRAMP-authorised cloud service provider · **OWNER** project owner / security and compliance team / NHES |
| **Status** | See below |

### 1.2 Status labels

| Label | Meaning |
|---|---|
| **Confirmed** | Required by the project owner's compliance scope (FedRAMP and W3C) |
| **Proposed** | Mapping or approach proposed by this document for the security team / accessibility lead to accept |
| **Needs confirmation (owner)** | Depends on a decision not yet made (for example the hosting environment) |

### 1.3 Ground rules

1. **Compliance scope:** FedRAMP and W3C standards only (project owner decision, 30 Nov 2026). The further standards in PRD §10 (Section 508, ADA, OWASP, NIST CSF, NIST SP 800-63-4, NH and federal UI rules, NIST AI RMF) are **out of the documented compliance scope**; this documentation does not assess them. The PRD's product rules stay ([02 §7.3](02-prd.md#73-product-rules-kept-from-the-source-prd-not-compliance-standards)).
2. **No compliance claim without evidence.** A row is met only when its validation evidence exists and the reviewer accepts it.
3. **No change to approved business requirements, UI functionality or design.** Where a control might require a UI change (for example a system use notification, AC-8), it is recorded as an open question (`Q35`).
4. **The control baseline is owned by the security / compliance team.** These FedRAMP mappings are a proposed starting point for the system security plan (SSP). Selection, tailoring and inheritance from the cloud service provider are decided during authorization (`Q32`).

---

## 2. Standards in scope

| Standard | Version | Applies as | Status |
|---|---|---|---|
| W3C Web Content Accessibility Guidelines (WCAG) | **2.2 Level AA** | Design, build, test and release target for every screen and state (exceeds the PRD's required 2.1 AA; matches its 2.2 AA target) | Confirmed |
| W3C WAI-ARIA and the ARIA Authoring Practices Guide (APG) | WAI-ARIA 1.2 | Patterns: disclosure, tabs, dialog / drawer, popover / tooltip, multi-select listbox, checkbox, sortable table, meter, live regions | Confirmed |
| W3C HTML and CSS (valid markup, W3C validators) | Current | Semantic, valid markup | Confirmed |
| W3C WCAG-EM (evaluation methodology) | 1.0 | Method for the accessibility evaluation and any conformance report | Proposed (`Q33`) |
| FedRAMP | **Moderate** baseline (as stated in the PRD); final level per the approved hosting | Security baseline for hosting and the application within the authorization boundary | Confirmed (framework) / Needs confirmation (environment, boundary — `Q17`, `Q32`) |
| FedRAMP baseline controls (catalog: NIST SP 800-53 Rev. 5) | Rev. 5 | Security controls implemented by FE, BE and HOST | Proposed mapping (§4) |
| FIPS-validated cryptography (required by FedRAMP control SC-13) | As required by FedRAMP | TLS in transit and encryption at rest | Confirmed (HOST / BE) |

---

## 3. W3C — accessibility (WCAG 2.2 Level AA)

*Target: WCAG 2.2 AA for all screens and states. The full test matrix is in [09 §11](09-testing-strategy.md#11-accessibility-test-requirements).*

| ID | Requirement (WCAG SC) | Area | Implementation approach | Validation | Resp. | Status |
|---|---|---|---|---|---|---|
| CMP-A11Y-01 | Semantic structure (1.3.1 Info and Relationships; 2.4.6 Headings and Labels; 2.4.2 Page Titled) | All screens | Landmarks (`nav`, `main`, `aside` rail), one `h1` per page, ordered headings, real lists and tables ([08 §7](08-coding-standards.md#7-accessibility-checklist-wcag-22-aa)) | axe; manual landmark / heading review | FE | Confirmed |
| CMP-A11Y-02 | Keyboard access (2.1.1; 2.1.2 No Keyboard Trap; 2.4.3 Focus Order) | All controls: tabs, chips, ◎ trace chips, multi-selects, edit icons, popovers, drawers, table rows | Native elements; APG primitives; focus trap only in modal drawers / dialogs | Keyboard-only E2E and manual pass | FE | Confirmed |
| CMP-A11Y-03 | Focus Visible (2.4.7) and **Focus Not Obscured (Minimum) 2.4.11** | Sticky claim top bar, right rail, drawers, notice centre | `--focus-ring` token; `scroll-margin` so focused items are never hidden behind sticky areas | Manual check per screen | FE | Confirmed |
| CMP-A11Y-04 | Name, Role, Value (4.1.2) and Status Messages (4.1.3) | Notice centre, Saving… / Saved, reflection countdown, View Responses NEW, history results summary, Submit / Complete outcomes | Accessible names; polite live regions (`role="status"`); the countdown announced at intervals | Screen-reader checks; axe | FE | Confirmed |
| CMP-A11Y-05 | Labels or Instructions (3.3.2); Identify Input Purpose (1.3.5) | Sign in, notes, Resolve, reasoning, call responses, filters | Visible labels; `autocomplete` on sign-in; hints linked by `aria-describedby` | axe; manual | FE | Confirmed |
| CMP-A11Y-06 | Error Identification (3.3.1); Error Suggestion (3.3.3) | Sign-in errors; required reasoning; Submit / Complete "what is missing" messages | Inline errors linked to fields; the message says what to do (Design §8 wording) | Component tests; manual | FE | Confirmed |
| CMP-A11Y-07 | **Redundant Entry 3.3.7**; **Accessible Authentication (Minimum) 3.3.8** | Sign in; reflection composer and decision buffers | Paste and password managers allowed; no cognitive test; entered text kept across steps (switching Send / Call clears only by design, with confirmation) | Manual | FE | Confirmed |
| CMP-A11Y-08 | Contrast (Minimum) 1.4.3; Non-text Contrast 1.4.11 | Tokens; 10–11 px uppercase labels; faded locked rows; confidence colours; pills | Measure every token pair; report failures in the approved design for approval ([03 §17.3](03-ui-workflow.md#173-items-recorded-but-not-added)) | Contrast checker; axe | FE / OWNER | Confirmed |
| CMP-A11Y-09 | Reflow 1.4.10; Resize Text 1.4.4 | All screens (desktop 1024 px+, rail stacks below 1280 px) | 200% text without loss; reflow at 320 CSS px is a **documented exception**: the project owner kept the desktop-only design (`Q28`, answered 30 Nov 2026) | 200% / 400% zoom tests; results recorded for the accessibility lead | FE / OWNER | Confirmed (resize) / Documented exception — accessibility lead acceptance pending (`Q28`) |
| CMP-A11Y-10 | **Dragging Movements 2.5.7** | — (no drag interactions in DecisionInsights) | None needed; any future drag needs a single-pointer alternative | Review | FE | Confirmed |
| CMP-A11Y-11 | **Target Size (Minimum) 2.5.8** | Icon buttons (pin, ✕, info, edit, trash), chips, stars, pagination | ≥ 24×24 CSS px hit areas, or spacing per the exception | Manual measurement | FE | Confirmed |
| CMP-A11Y-12 | **Consistent Help 3.2.6** | All screens (if help is added) | Any help link keeps the same relative position; none in the approved design | Review | FE / OWNER | Confirmed |
| CMP-A11Y-13 | Content on Hover or Focus 1.4.13 | AI Recommendation pill, AI Reasoning badge, readiness breakdown, Answered popover, notice-centre full text, issue full names, timeline info icons | Shared `Tooltip` / `Popover`: opens on focus, dismissible (Esc), hoverable, persistent | Keyboard and pointer tests | FE | Confirmed |
| CMP-A11Y-14 | Use of Color 1.4.1 | Severity, confidence bands, readiness, gaps, open-flag count, decision status, NEW, issue colours | Always text or an icon with a text alternative alongside colour | Manual review | FE | Confirmed |
| CMP-A11Y-15 | Pause, Stop, Hide 2.2.2; motion preference | Pulsing status, notice transitions, countdown | No auto-moving content > 5 s; `prefers-reduced-motion` removes transitions (`DI-UI-07`) | Manual | FE | Confirmed |
| CMP-A11Y-16 | Timing Adjustable 2.2.1 | Idle timeout (15 min); reflection countdowns (information only) | Idle warning with Stay signed in; countdowns never act on the adjudicator's session | E2E idle test | FE / BE | Confirmed |
| CMP-A11Y-17 | Non-text Content 1.1.1 | Stars, meters, icons, highlights, document images | Text alternatives ("4 out of 5, Good"); `role="meter"` values; decorative icons `aria-hidden` | axe; screen reader | FE | Confirmed |
| CMP-A11Y-18 | Tables and sorting (1.3.1; 4.1.2) | Dashboard table, facts tables, evidence table, history | Native tables; header buttons with `aria-sort`; captions / labels | axe; manual | FE | Confirmed |
| CMP-A11Y-19 | Language of Page 3.1.1 | All screens | `lang="en"` | HTML validation | FE | Confirmed |
| CMP-A11Y-20 | Focus management in dialogs and drawers (2.4.3; APG dialog) | Claim drawer, trace drawer, Claimant History, document viewer, idle dialog, confirmation popovers | Focus moves in, is trapped (modal), returns to the trigger; Esc closes | Keyboard E2E | FE | Confirmed |
| CMP-W3C-01 | Valid HTML (W3C) | Built pages | Lint rules; validator on built pages | W3C validator in CI | FE | Confirmed |
| CMP-W3C-02 | WAI-ARIA 1.2 and APG patterns | All widgets | Use Radix primitives; no conflicting ARIA ([05 §8](05-component-inventory.md#8-accessibility-contract-per-component)) | Review; screen reader | FE | Confirmed |
| CMP-W3C-03 | Evaluation per WCAG-EM | Release | Representative sample of screens and states; evaluation report | Accessibility lead sign-off | OWNER | Proposed (`Q33`) |

---

## 4. FedRAMP — baseline controls (proposed mapping)

*FedRAMP baseline controls are taken from the NIST SP 800-53 Rev. 5 catalog. This is a proposed starting point for the SSP. Most controls are shared between FE, BE and the cloud service provider (HOST), and some will be inherited.*

| ID | Control | Area | Implementation approach | Validation | Resp. | Status |
|---|---|---|---|---|---|---|
| CMP-FED-AC-2 | AC-2 Account Management | Adjudicator accounts | Accounts and roles managed in the IdP / API; the UI shows only `GET /me` | IdP / API review | BE / OWNER | Proposed (`Q3`) |
| CMP-FED-AC-3 | AC-3 Access Enforcement | All claim data | The server enforces the adjudicator role and **assigned claims only**; UI guards are UX only | Authorization tests (IDOR on claim IDs) | BE (FE supports) | Proposed |
| CMP-FED-AC-6 | AC-6 Least Privilege | Claimant data | Only `ssnLast4`; minimum fields per screen; claimant name never in URLs | API review; FE tests | BE / FE | Proposed |
| CMP-FED-AC-7 | AC-7 Unsuccessful Logon Attempts | Sign in | Server lockout / rate limit; UI retry hint for 423 / 429 (`DI-FR-LG-04`) | Negative tests | BE / FE | Proposed (`Q3`) |
| CMP-FED-AC-8 | AC-8 System Use Notification | Sign in | Not in the approved design; recorded as a question | — | OWNER | Needs confirmation (`Q35`) |
| CMP-FED-AC-11 | AC-11 Device Lock / session inactivity | All screens | Idle warning at 15 min, then sign-out (`DI-FR-LG-05`) | E2E idle test | FE | Proposed |
| CMP-FED-AC-12 | AC-12 Session Termination | Sign out, idle | Clear the token, query cache and per-claim state; `POST /auth/logout` | E2E; storage inspection | FE / BE | Proposed |
| CMP-FED-AU-2 | AU-2 Event Logging | Every state-changing action | Backend logs flag resolution, every reflection action, contact attempts, reasoning, drafts, submits, Complete, notes, pins (`DI-NFR-12`) | Audit log review | BE | Proposed |
| CMP-FED-AU-3 | AU-3 Content of Audit Records | All API calls | `X-Request-Id` on every request; records hold user, time, request ID, old and new values | Interceptor test; log review | FE / BE | Proposed |
| CMP-FED-AU-12 | AU-12 Audit Record Generation | BFF | Generated server-side for every call in [06 §4](06-api-contracts.md#4-endpoints) | Log review | BE / HOST | Proposed |
| CMP-FED-IA-2 | IA-2 Identification and Authentication | Sign in | JWT login for the POC; OIDC with MFA at MVP behind one `AuthProvider` | Auth tests; IdP config review | BE / OWNER (FE supports) | Proposed (`Q3`) |
| CMP-FED-IA-11 | IA-11 Re-authentication | Token expiry | One silent refresh on 401, then sign-in with `returnTo` | Interceptor tests | FE / BE | Proposed |
| CMP-FED-SC-7 | SC-7 Boundary Protection | SPA and BFF | CSP and security headers (Spec §6.2); exact-origin CORS | Header checks per environment | HOST / BE (FE compatible) | Proposed |
| CMP-FED-SC-8 | SC-8 Transmission Confidentiality | All traffic | HTTPS only; HSTS | TLS scan | HOST / BE | Proposed |
| CMP-FED-SC-13 | SC-13 Cryptographic Protection | Transit and rest | FIPS-validated modules | HOST attestation | HOST / BE | Confirmed (HOST / BE) |
| CMP-FED-SC-23 | SC-23 Session Authenticity | Tokens | Access token in memory; refresh cookie `HttpOnly; Secure; SameSite=Strict` | Storage inspection; cookie flags | FE / BE | Proposed |
| CMP-FED-SC-28 | SC-28 Protection of Information at Rest | Browser storage; databases | Nothing sensitive in `localStorage` / `sessionStorage`; server encryption at rest | Storage inspection tests; HOST attestation | FE / BE / HOST | Proposed |
| CMP-FED-SI-3 | SI-3 Malicious Code Protection | Documents | Scanned on upload; served inline to authorised users | Backend tests | BE / HOST | Proposed |
| CMP-FED-SI-10 | SI-10 Information Input Validation | All forms and rendered text | Schema-built requests (API rejects unknown fields); AI, claimant and adjudicator text rendered as text | XSS payload tests; unit tests | FE / BE | Proposed |
| CMP-FED-SI-11 | SI-11 Error Handling | All errors | Safe messages with the request ID; no stack traces | Negative tests | FE / BE | Proposed |
| CMP-FED-SI-12 | SI-12 Information Management and Retention | Decisions, notes, audit | Retention per NHES schedules | Policy review | BE / OWNER | Needs confirmation (`Q18`) |
| CMP-FED-CM-7 | CM-7 Least Functionality | Production build | No mocks, Demo accounts, devtools or test buttons in production | Build check (`check:no-mocks`, Proposed) | FE | Proposed |
| CMP-FED-RA-5 | RA-5 Vulnerability Monitoring and Scanning | Dependencies | `npm audit` / dependency scanning in CI; secret scanning | CI reports | FE / BE / HOST | Proposed |
| CMP-FED-SA-11 | SA-11 Developer Testing and Evaluation | Codebase | Unit, component, E2E, accessibility and security tests ([09](09-testing-strategy.md)) | CI evidence | FE / BE | Proposed |
| CMP-FED-SR-3 | SR-3 Supply Chain Controls | Frontend dependencies | No runtime CDN; lockfile; SBOM per release | SBOM; build review | FE | Proposed |

---

## 5. FedRAMP — authorization and hosting

| ID | Requirement | Area | Approach | Resp. | Status |
|---|---|---|---|---|---|
| CMP-FED-HOST-01 | Hosting on a FedRAMP-authorised (Moderate) cloud service | Production | Decide the platform early | OWNER / HOST | Needs confirmation (`Q17`, `Q32`) |
| CMP-FED-HOST-02 | Authorization boundary and inherited controls defined in the SSP | System | The security team defines the boundary (SPA, BFF, databases, IdP) | OWNER | Needs confirmation (`Q32`) |
| CMP-FED-HOST-03 | Continuous monitoring and incident response | Operations | Per the hosting provider and NHES / DoIT procedures | HOST / OWNER | Needs confirmation |
| CMP-FED-HOST-04 | Penetration testing and DAST on deployed environments | UAT / production | Scheduled by the security team | OWNER | Needs confirmation (`Q34`) |

---

## 6. Evidence log

| Evidence | Produced by | Mapping | Location (proposed) | Status |
|---|---|---|---|---|
| axe results (component and E2E) | CI | `CMP-A11Y-*` | CI artifacts | Not started |
| Manual WCAG 2.2 AA matrix | Accessibility tester | `CMP-A11Y-*`, `CMP-W3C-03` | `evidence/a11y/` | Not started |
| Screen-reader and browser matrix results | Accessibility tester | `CMP-A11Y-04`, `-17`, `-20` | `evidence/a11y/` | Not started |
| HTML validation report | CI | `CMP-W3C-01` | CI artifacts | Not started |
| Visual parity snapshots | CI / reviewer | `DI-UI-01`, `-10` | `e2e/__snapshots__/` | Not started |
| Storage / URL / log inspection tests | CI | `CMP-FED-SC-28`, `AC-6` | CI artifacts | Not started |
| Session tests (idle, sign-out, refresh) | CI | `CMP-FED-AC-11`, `AC-12`, `IA-11` | CI artifacts | Not started |
| XSS and input tests | CI | `CMP-FED-SI-10` | CI artifacts | Not started |
| Header and CSP checks per environment | CI / HOST | `CMP-FED-SC-7` | Environment reports | Not started |
| Dependency, secret scans and SBOM | CI | `CMP-FED-RA-5`, `SR-3` | CI artifacts | Not started |
| pdf.js version and settings (M8c): pdfjs-dist 6.5.438, which includes the CVE-2024-4367 fix; eval and XFA off; worker served from the app; licences MIT / Apache-2.0 in the SBOM | FE | `CMP-FED-RA-5`, `SR-3` | `webapp/package-lock.json`; [04 §4.4](04-technical-architecture.md#44-versions); `npm run --silent sbom` | Checked locally (2 Dec 2026); CI evidence not started |
| Production build check (no mocks / demo) | CI | `CMP-FED-CM-7` | CI artifacts | Not started |
| Backend audit and authorization tests | Backend | `CMP-FED-AU-*`, `AC-3` | Backend repository | Not started |
| HOST attestations (FedRAMP package) | HOST / OWNER | `CMP-FED-SC-8`, `SC-13`, `HOST-*` | Security team | Not started |

Who signs the evidence and which results gate a release: `Q34`.

---

## 7. Open questions related to compliance

| # | Question | Owner |
|---|---|---|
| Q17 | Hosting platform and its FedRAMP / GovRAMP status | NHES / DoIT |
| Q18 | Retention periods | NHES legal |
| Q28 | WCAG reflow at 320 CSS px vs the desktop-only design — **answered by the project owner** (keep desktop; documented exception); acceptance of the exception still needed | Accessibility lead |
| Q32 | FedRAMP authorization boundary, impact level, inherited controls | Security team, DoIT |
| Q33 | Accessibility evaluation method (WCAG-EM) and evaluator | Accessibility lead |
| Q34 | Release gates and evidence sign-off | Security team / project owner |
| Q35 | Any FedRAMP control needing a visible UI change (e.g. AC-8) | Security team / project owner |

Full list: [01 §10](01-project-overview.md#10-master-list-of-open-questions).
