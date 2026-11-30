---
name: poc-analysis
description: Analyse the approved DecisionInsights adjudicator prototype in poc-reference/ (read-only) to inventory pages, components, buttons, interactions, styles, assets and demo data, compare it with docs/02-03 (requirements and UI workflow), and note WCAG 2.2 AA and FedRAMP-related observations. Use before building or changing a screen, when asked how the prototype behaves, or when checking a requirement against the prototype. Never modifies the prototype or the original sources.
argument-hint: "[page, feature or question, e.g. 'Reflection Questions step' or adjudicator-dashboard.html]"
---

# POC analysis

## Objective

Produce an accurate, evidence-based description of what the approved prototype does, so that the React rebuild reproduces it exactly. Flag differences from the docs, accessibility concerns and security observations for decision, without touching `poc-reference/` or the original sources.

## When to use

- Before starting work on a screen, section or component (milestone planning, `docs/10`).
- When a requirement, design or button behaviour needs to be confirmed against the prototype.
- When the docs and the prototype seem to disagree.

## Steps

1. **Scope.** Take the page, feature or question from the arguments. If none is given, ask which area to analyse.

   In-scope prototype files (`docs/01` §4–§5):
   - `pages/claim-file-process-new.html`
   - `pages/adjudicator-dashboard.html` (a DEV page)
   - `pages/login.html` (adjudicator account only)
   - `pages/ai-analysis-lab.html`, but only as the design source for the Analysis tab and trace drawer

   Out of scope:
   - the `claim-file-process-history.html` variant
   - the claimant pages

2. **Read the docs first:**
   - `docs/03-ui-workflow.md` for the screen: elements, buttons, states, exact messages, the lock table (§2.5), confirmations (§2.6), prototype-only items (§15) and accessibility notes (§17).
   - `docs/02-prd.md` §4 for the requirement IDs, and §9 for the known differences and sample-data inconsistencies.
   - `docs/05-component-inventory.md` §6 (parity map) and §7 (prototype code not carried over).
   - `docs/01-project-overview.md` §5.4 (prototype-only items) and §10 (open questions).
   - The original PDFs (`docs/existing-docs/`) only to check a detail. Extract them with `pdftotext -layout`, then `iconv -f WINDOWS-1252 -t UTF-8`, into the scratchpad.

3. **Read the prototype source.** Read the page HTML, the CSS rules it uses (`css/tokens.css`, `components.css`, `app-new.css`, `ai-analysis-brief.css`) and the JS behaviour (`js/prototype-new.js`, `ai-analysis-brief.js`, `reflection-channel.js`).
   - Follow every handler a control triggers. Several areas are injected by JS (Accept cards, Attention Required rows, the Claimant History body).
   - Read the dated decision comments, such as `(user, 2026-10-22)`. They explain the current behaviour.

4. **Optionally view it running.**
   - Serve `poc-reference/` with any static server (for example `npx serve poc-reference`). Under `file://` the scripts don't run.
   - Sign in with the Adjudicator demo account.
   - The dashboard's default "last 30 days" filed filter hides the August-2026 sample rows. Clear the filed dates, or set the clock to 08/28/2026 as the design screenshots did.
   - Changing browser storage is fine; changing files is not.

5. **Inventory** the following:
   - elements and layout
   - every button and control, with its trigger, result and enable/disable or lock rule
   - dialogs, popovers and drawers
   - navigation targets
   - validation and character limits
   - exact wording
   - states: loading, empty, error, locked, submitted or completed
   - tokens, classes and icons (`data-lucide` names)
   - hard-coded demo data

6. **Classify each item** as one of:
   - ships
   - prototype-only (`docs/03` §15)
   - DEV-only
   - differs from the docs (cite the `docs/02` §9 row or the `Q` number)

7. **Accessibility review (W3C, WCAG 2.2 AA).** Check against `docs/11` §3:
   - structure (`CMP-A11Y-01`)
   - keyboard and focus (`-02`, `-03`, `-20`)
   - names and status messages (`-04`)
   - forms (`-05`…`-07`)
   - contrast (`-08`)
   - reflow (`-09`; a documented exception per `Q28`, so not a new finding)
   - target size (`-11`)
   - hover content (`-13`)
   - colour (`-14`)
   - motion and timing (`-15`, `-16`)
   - non-text content (`-17`)
   - tables (`-18`)

   Note each concern with its success criterion, its `CMP-*` ID and its `file:line`.

8. **Security and FedRAMP observations.** Note prototype behaviour that must not be copied, with the `CMP-FED-*` row from `docs/11` §4:
   - `localStorage` for the reflection channel (SC-28)
   - `innerHTML` with dynamic text (SI-10)
   - demo credentials and the test button (CM-7)
   - CDN scripts (SR-3)
   - browser-side deadlines

   For each one, give the responsible party: FE, BE, HOST or OWNER.

9. **Compare with the docs.** List what the prototype has that the docs miss, and what the docs require that the prototype lacks. Reference existing `Q` numbers (`docs/01` §10); propose a new question only where none exists.

## Mandatory rules

- **Never create, edit, rename or delete anything in `poc-reference/`, `docs/existing-docs/` or the Spec PDF in `docs/`.**
- Report only what the source shows. Quote exact wording and cite `file:line` or a doc section. Mark anything inferred as "Inferred".
- Don't invent business rules, endpoints or data shapes. Prototype demo data (which contradicts itself, `docs/02` §9.3) is not a contract.
- Report accessibility conflicts with the approved design as findings for approval, never as silent design changes.
- Compliance scope is **FedRAMP and W3C only** (`docs/01` §12). Don't assess Section 508, ADA, OWASP or NH/NHES rules, and never claim compliance or non-compliance overall.
- Don't start React development as part of this skill. If a doc needs updating, use the `documentation-maintenance` skill.

## Expected output

A plain-language report in chat, unless a file is requested, with these sections:

1. Scope analysed (files and doc sections read).
2. Inventory tables: elements, buttons and interactions, dialogs and drawers, states, wording, styles and tokens, icons, demo data.
3. Classification: ships, prototype-only, DEV or differs.
4. Accessibility concerns: the WCAG SC, the `CMP-A11Y-*` ID, the location and a direction marked "for approval".
5. Security and FedRAMP observations: the `CMP-FED-*` row, the location and the owner.
6. Differences from the docs, with `Q` numbers and any proposed new questions.
7. Confirmation that no POC or original-source files were changed.

## Acceptance criteria

- [ ] Every button and control in scope is listed with its trigger, result and lock or enable rule.
- [ ] Every finding cites a prototype `file:line` or a doc section.
- [ ] Prototype-only, DEV and out-of-scope items are identified.
- [ ] Accessibility concerns map to a WCAG 2.2 SC and a `CMP-A11Y-*` / `CMP-W3C-*` ID; security observations map to a `CMP-FED-*` row and an owner.
- [ ] No requirement, endpoint or compliance claim is invented.
- [ ] `poc-reference/` and the original sources are unchanged.
