---
name: documentation-maintenance
description: Update the DecisionInsights docs (docs/01-11), CLAUDE.md and the .claude/skills files when an approved requirement, design, API contract or architecture decision changes - keeping IDs stable, versions and change logs current, cross-links valid and compliance traceability (requirement -> CMP ID -> test -> evidence) intact, and flagging items that need project owner or security team approval - while never editing the original sources (PRD, Design Document, Spec, Reading Guide) or poc-reference/. Use after a decision is approved, when an open question is answered, when the backend confirms an endpoint, or when docs and code disagree.
argument-hint: "[the approved change or answered question, e.g. 'Q5 answered: 48 h deadline confirmed']"
---

# Documentation maintenance

## Objective

Keep the documentation set, CLAUDE.md and the skills accurate, consistent and traceable as decisions are made. Never let them state unapproved requirements or unsupported compliance claims.

## What this skill maintains — and never touches

- **Maintains:** `docs/01`–`docs/11`, `CLAUDE.md` and `.claude/skills/*/SKILL.md`.
- **Never edits** (the original sources):
  - `docs/DecisionInsight-Frontend-Technical-Specification-v0.1.pdf`
  - everything under `docs/existing-docs/` (PRD, Design Document, Reading Guide, screenshots, wireframes, tools)
  - `poc-reference/`

## When to use

- An open question (`Q1`–`Q35`, `docs/01` §10) is answered, or a new one is raised.
- The backend confirms, changes or adds an endpoint (`docs/06`, `docs/07`); a gap G1–G13 closes.
- A conflict is resolved: Spec vs Design (`docs/02` §9.1), prototype vs Design (§9.2), a backend-design difference (`docs/06` §7), or a WCAG conflict.
- The compliance scope, hosting (`Q17`), the boundary (`Q32`) or the test gates (`Q34`) are decided.
- The app is scaffolded and real commands exist (CLAUDE.md, `docs/08` §11, `docs/09` §1).
- Code and docs disagree.

## Steps

1. **Confirm approval.** Identify the decision, who approved it and the date.
   - If it isn't approved, change no requirement. Record it as an open question in `docs/01` §10 with its owner and status "Needs confirmation", and stop.

2. **Find every affected place.** Search all docs, CLAUDE.md and the skills for the IDs and terms involved (`DI-*`, `CMP-*`, `Q*`, `A*`, `R*`, `M*`, `G*`, endpoint paths, component names). Typical chains:

   | Change | Places to update |
   |---|---|
   | Requirement or UI | `docs/02` → `docs/03` → `docs/05` → `docs/09` (scenarios, traceability) → `docs/10` |
   | API | `docs/06` → `docs/07` → `docs/04` §8 (mocks) → `docs/09` |
   | Compliance | `docs/11` → `docs/02` §7–§8.1 → `docs/04` §15 → `docs/08` §13 → `docs/09` §11–§13 → `docs/01` §12 |
   | Stack, commands or structure | CLAUDE.md → `docs/04` → `docs/08` → the affected skills |

3. **Edit consistently.**
   - Use the same wording and IDs everywhere.
   - Label every statement Confirmed, Proposed, Assumption, TBD, Verify or Prototype only (`docs/01` §1.1), and cite the source (PRD §, Design §, Spec §, RG, or the decision with its date).

4. **Keep IDs stable.**
   - Never renumber or delete requirement, question, assumption, risk, milestone, gap or `CMP-*` IDs.
   - Mark removed items "Withdrawn in vX.Y" and strike them through.
   - Add new IDs at the end of their series.
   - The PRD's `DI-*` IDs are used exactly as published.

5. **Version each changed doc.** Bump the version in its header table and add a change-log entry with the date and a one-line summary.

6. **Maintain compliance traceability** in `docs/11`:
   - Each `CMP-*` row has a requirement, an approach, a validation, a responsibility (FE, BE, HOST or OWNER) and a status.
   - Each `DI-CMP-*` criterion (`docs/02` §8.1) points to defined `CMP-*` rows.
   - Tests in `docs/09` reference them.
   - Evidence is listed in `docs/11` §6.

7. **Flag approvals.** List every item that needs a decision from the project owner, NHES, the backend developer or the security / compliance team, using existing `Q` numbers.

8. **Verify.** Run a read-only link and ID check over docs 01–11 (a small Node script in the scratchpad). Confirm that:
   - every relative link and `#anchor` resolves
   - every referenced `Q`, `A`, `R`, `DI-*`, `DI-CMP-*` and `CMP-*` ID is defined in its home doc
   - each skill's frontmatter `name` matches its folder

9. **Report** the changes.

## Mandatory rules

- Document only approved decisions or clearly labelled proposals. Don't invent requirements, API contracts or regulatory obligations.
- Compliance scope is **FedRAMP and W3C (WCAG 2.2 AA) only** (project owner decision, 30 Nov 2026). Don't reintroduce the PRD §10 extras (Section 508, ADA, OWASP, NH/NHES laws) unless the project owner approves a scope change. Then update every affected doc, CLAUDE.md and the skills together, as a versioned change.
- The product rules in `docs/02` §7.3 are product requirements, not compliance standards. Keep them.
- Never state or imply formal compliance (FedRAMP authorization, WCAG conformance) without the assessment, evidence and approval being recorded.
- Never edit the original sources or `poc-reference/`. Make no unrelated edits, and don't reformat whole documents.
- Keep CLAUDE.md concise: point to the docs instead of copying them.

## Expected output

- The updated docs, CLAUDE.md and/or skill files, each changed doc with a bumped version and a change-log entry.
- A plain-language summary listing:
  - the files and sections changed, and why
  - the IDs added, changed or withdrawn
  - the traceability updates
  - the questions answered or raised
  - the items needing approval, with their owners
  - the result of the link and ID check

## Acceptance criteria

- [ ] Every edit traces to an approved decision, or is labelled Proposed or Needs confirmation.
- [ ] No ID was renumbered or deleted; withdrawn items are marked.
- [ ] The version and change log are updated in every changed doc.
- [ ] All links and anchors resolve, and every referenced ID is defined.
- [ ] The compliance chain (requirement → `CMP-*` → test → evidence → owner) is complete for anything touched.
- [ ] There are no unsupported compliance claims and no out-of-scope standards.
- [ ] The original sources and `poc-reference/` are unchanged.
