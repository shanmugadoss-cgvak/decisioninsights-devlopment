---
name: component-development
description: Create or refactor reusable DecisionInsights React components (shared primitives, layout and claim-file feature components from docs/05, such as issue rows, accept cards, notice centre, drawers, resolve popover, reflection composer) with single responsibilities, semantic HTML, WAI-ARIA 1.2/APG patterns, full keyboard accessibility and prototype-matching styling. Use when building, splitting or reviewing a component, choosing an accessible primitive (dialog, sheet/drawer, popover, tooltip, tabs, collapsible, checkbox, radio group, select, multi-select), or writing a component's accessibility contract.
argument-hint: "[component name, e.g. ResolvePopover, NoticeCentre or AcceptCard]"
---

# Component development

## Objective

Build each component once, as a small and reusable unit that looks exactly like the prototype. It must be usable by keyboard and screen reader, meet its accessibility contract in `docs/05` §8, and be safe with untrusted AI and claimant text.

## When to use

- When adding a component from `docs/05`: §2 shared primitives, §3 layout, §4 feature components.
- When extracting repeated UI into a shared component. Repeating prototype patterns:
  - icon card header with Collapse
  - rail widget
  - pills and badges
  - confidence and meter
  - star rating
  - confirmation popover
  - side drawer
  - empty state
- When reviewing a component for reuse, accessibility or security.

## Steps

1. **Find it in `docs/05`.** Note:
   - its location: `components/` if shared, `features/<area>/` if feature-only
   - its responsibility
   - the prototype element it replaces (§6 parity map)
   - its icon (§5)
   - its accessibility contract (§8)
   - its security notes (§9)
   - its wording and states, from `docs/03`

   If the component isn't listed, explain why it's needed and confirm before creating it.

2. **Check for reuse.** Search `components/` and `hooks/` first, and avoid near-duplicates. The Eligibility and Decision issue rows share one visual language.

3. **Design the API.**
   - Typed props, with callbacks named `on<Event>`.
   - Controlled where state is shared.
   - No data fetching in shared components.
   - No business logic in JSX. Rules such as the sub-issue rule (`docs/02` §4.5) live in tested helpers.

4. **Semantics first.**
   - Use native elements.
   - For complex widgets, use the shadcn/Radix primitive that implements the APG pattern, restyled to the prototype (`DI-UI-03`):
     - Dialog
     - Sheet (drawers)
     - Popover
     - Tooltip
     - Tabs
     - Collapsible
     - Checkbox
     - Radio group
     - Select
     - multi-select (Popover + Command)

5. **Keyboard** (`CMP-A11Y-02`, `-03`, `-20`):
   - Every action is reachable and operable by keyboard, in a logical order.
   - The focus ring is visible and not obscured by the sticky top bar or the rail.
   - Drawers and dialogs trap focus, close with Esc and return focus.
   - Popovers are dismissible.
   - Table rows open with Enter / Space.

6. **Name and announce** (`CMP-A11Y-04`, `-13`, `-17`):
   - Icon buttons get names; decorative icons are `aria-hidden`.
   - Expose state: `aria-pressed`, `aria-expanded`, `aria-sort`, and disabled reasons via `aria-describedby`.
   - Use `role="meter"` for readiness and confidence bars.
   - Use polite live regions where `docs/05` §8 says so.
   - Hover content also opens on focus.

7. **Style.**
   - `@theme` tokens and `cn()` only.
   - Targets of at least 24×24 CSS px (`CMP-A11Y-11`).
   - Respect `prefers-reduced-motion`.
   - Desktop layouts at 1440, 1280 and 1024 px.
   - Visual decisions follow the `ui-preservation` skill.

8. **Secure** (`docs/05` §9; `CMP-FED-SI-10`, `SI-11`, `SC-28`, `AC-6`):
   - Render text as text only; never use `dangerouslySetInnerHTML`.
   - Build highlights as React nodes.
   - Show safe errors only.
   - No sensitive data in storage.
   - Only `ssnLast4`.

9. **Test** (`testing-and-validation` skill):
   - RTL tests by role and name
   - keyboard tests
   - axe
   - one test per state, including locked and submitted

10. **Use i18n.** All text comes from translation keys, worded as in `docs/03`.

## Mandatory rules

- One component per file, PascalCase, with a single responsibility. Shared components never import from `features/`.
- Prefer native HTML, and add ARIA only when needed. No nested interactive elements.
- No hard-coded colours or spacing, no `!important` and no inline styles except dynamic values.
- Don't change the approved look or behaviour. Report WCAG conflicts for approval (`ui-preservation` skill).
- Avoid test IDs; components must be findable by role and name.
- Compliance scope is W3C (WCAG 2.2 AA, WAI-ARIA 1.2/APG, valid HTML) plus the FedRAMP-mapped input and output handling. Don't apply Section 508, ADA or NH/NHES criteria.
- Never modify `poc-reference/` or the original sources. Build only components for approved work.

## Expected output

- A component file, with co-located `.test.tsx` and i18n keys.
- A short note giving:
  - its responsibility and props
  - the APG pattern used
  - its keyboard behaviour
  - the requirement and `CMP-*` IDs it supports
  - any deviation or WCAG conflict raised for approval

## Acceptance criteria

- [ ] It matches its `docs/05` entry and `docs/03` (look, icon, wording, behaviour, accessibility contract).
- [ ] It is fully keyboard-operable, with focus visible, not obscured and returned correctly.
- [ ] Roles, names and states are exposed, and axe reports no WCAG 2.2 AA violations.
- [ ] Targets are at least 24×24 CSS px and reduced motion is respected.
- [ ] It is styled with tokens only, with no duplicate, no dynamic HTML injection and no hard-coded copy.
- [ ] Tests pass, querying by role and name.
