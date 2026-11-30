---
name: ui-preservation
description: Keep the DecisionInsights React UI identical to the approved adjudicator prototype and docs/03 UI workflow (layout, colours, Manrope font, spacing, icons, exact wording, button behaviour, lock and states, desktop responsive layout), and report any conflict with WCAG 2.2 AA or between sources instead of silently changing it. Use when building or reviewing any screen or component's look and behaviour, mapping prototype CSS to Tailwind tokens, or deciding whether a visual or behavioural change is allowed.
argument-hint: "[screen or component to check, e.g. 'Decision issue row' or 'Attention Required']"
---

# UI preservation

## Objective

The React app is a faithful rebuild, not a redesign (`DI-UI-01`). Any change to the approved look or behaviour, including one motivated by accessibility, is proposed and approved before it is made.

## When to use

- When building or reviewing a screen or component's visual design or interactions.
- When translating `poc-reference/css/` into Tailwind `@theme` tokens and restyled shadcn/Radix components.
- When an accessibility, security or library constraint seems to require a visible change.

## Steps

1. **Identify the reference.**
   - `docs/03-ui-workflow.md` for the screen and state: elements, buttons, exact messages, lock (§2.5), confirmations (§2.6), responsive (§16).
   - The prototype page in `poc-reference/pages/`.
   - The screenshots and wireframes in `docs/existing-docs/design-approval/`.

   The order of authority is `docs/01` §7: Design v1.3, then the prototype. Use the `poc-analysis` skill if the behaviour isn't already documented.

2. **List what must match.** Cover:
   - layout and spacing
   - colours, Manrope, type sizes, radius, shadow and motion timing
   - icons (`docs/05` §5 icon map)
   - exact wording (`docs/03`; held in i18n)
   - every button's trigger, result, enable/disable rule, confirmation and lock behaviour
   - dialogs, drawers and popovers
   - each state
   - the 1440 / 1280 / 1024 px layouts

3. **Map styles to tokens.**
   - Every value comes from the tokens in `docs/05` §1 via the Tailwind `@theme` (`DI-UI-02`). That includes the claim-file palette from `app-new.css` / `ai-analysis-brief.css`, which becomes named tokens with the claim file (M5).
   - Don't port `app-new.css` verbatim; reproduce its rendered look.
   - The default shadcn look must never appear (`DI-UI-03`).

4. **Check behaviour parity.**
   - Compare each control with the prototype JS and `docs/03`. Where the prototype and the design differ, follow `docs/02` §9 (the design wins).
   - Never reproduce the prototype-only items in `docs/03` §15.

5. **Check the responsive layout.** Desktop-first at 1440, 1280 and 1024 px; the rail stacks below 1280 px; no horizontal scroll (`DI-UI-08`). Narrower layouts are not built; WCAG reflow at 320 px is a documented exception (`Q28`, decided), so don't report it as a new conflict.

6. **Check accessibility against the approved design.** Use `docs/03` §17 and `docs/11` §3:
   - contrast (`CMP-A11Y-08`), including the faded locked rows and the 10–11 px labels
   - target size (`-11`)
   - focus visible and not obscured by the sticky top bar or rail (`-03`)
   - hover content on focus (`-13`)
   - colour never alone (`-14`)
   - reflow and resize (`-09`)
   - reduced motion (`-15`)

7. **Handle conflicts.** When the approved design fails a WCAG 2.2 AA criterion, or two sources disagree:
   - Keep the approved version in the code.
   - Record a finding: the screen, the element, the SC or requirement ID, the evidence (for example a measured contrast ratio), the smallest fix that keeps the design intent, and the owner.
   - Link it to an existing `Q` (`docs/01` §10, e.g. `Q24`, `Q35`) or propose a new one. Decided items (`docs/01` §10.4) are not reopened without the owner.
   - Items already recorded as "not added" are in `docs/03` §17.3.

8. **Verify visually.** Use Playwright snapshots against the prototype and the approved screenshots at 1440, 1280 and 1024 px (`docs/09` §6) via the `testing-and-validation` skill.

## Mandatory rules

- Never change the approved design, CSS values, colours, fonts, spacing, wording or button behaviour without the project owner's explicit approval.
- No hard-coded colours, spacing or shadows. Use tokens only, with no `!important` and no inline styles except dynamic values.
- **Report WCAG conflicts; don't silently fix them.** Apply a fix only after approval, then record it in the docs (`documentation-maintenance` skill).
- Invisible accessibility work that keeps the design unchanged is expected and needs no approval:
  - semantic elements and roles
  - accessible names
  - live regions
  - focus management
  - `aria-expanded`, `aria-pressed` and `aria-sort`
  - `role="meter"`
- Compliance scope is W3C (WCAG 2.2 AA) for this skill. Don't apply Section 508, ADA or NH/NHES criteria.
- Never modify `poc-reference/` or the original sources.

## Expected output

- A parity checklist for the screen or component: each item marked matches, differs (with the reason) or not yet built.
- A conflict list. Each entry gives the element, the WCAG SC and `CMP-A11Y-*` ID or requirement ID, the evidence, the proposed fix "for approval", the owner and the `Q` number.
- A confirmation that no unapproved visual or behavioural change was introduced.

## Acceptance criteria

- [ ] Every element, button, state and message in `docs/03` for the screen is checked against the prototype.
- [ ] All styling uses `@theme` tokens; no library default look appears.
- [ ] Wording matches `docs/03` exactly, through i18n keys.
- [ ] The layout matches at 1440, 1280 and 1024 px, with the rail stacking below 1280 px.
- [ ] Every WCAG conflict is reported with its SC, its `CMP-A11Y-*` ID and evidence, and none is fixed without approval.
- [ ] No prototype-only behaviour is reproduced; `poc-reference/` and the original sources are unchanged.
