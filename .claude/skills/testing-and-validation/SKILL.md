---
name: testing-and-validation
description: Plan, write and run DecisionInsights tests and quality checks following docs/09 - TypeScript type-check, lint, unit/component tests with MSW, Playwright E2E for the golden path, every reflection-question path and negative paths N1-N24, visual parity against the adjudicator prototype at 1440/1280/1024 px, every button and navigation path, WCAG 2.2 AA accessibility (axe plus manual), and frontend security tests mapped to FedRAMP controls. Use after building or changing a feature or component, before a merge or milestone sign-off, or when asked to verify, test or validate.
argument-hint: "[scope: feature, component, milestone or 'all']"
---

# Testing and validation

## Objective

Show, with evidence, that a feature matches the prototype and `docs/03`, meets its requirements, passes the static checks, works for keyboard and assistive technology users, and follows the frontend security rules. Every test traces to a requirement ID and, where relevant, a `CMP-*` ID.

## When to use

- After implementing or changing a feature, component, API module or mock.
- Before merging, at the end of a milestone (`docs/10`) and before UAT.
- When asked to "test", "verify", "validate" or "check" something.

## Steps

1. **Scope and trace.**
   - List the requirement IDs in scope (`docs/02`) and their row in the traceability table (`docs/09` §9).
   - Pick the scenarios: golden path `docs/09` §4.1, negative and edge paths N1–N24 in §4.2.

2. **Static checks.** Run them from `webapp/`, using the commands in CLAUDE.md. **Never fake results**; report any check that can't run, with the reason.
   - `npm run typecheck`, `npm run lint`, `npm run format:check`
   - a single test: `npx vitest run src/path/File.test.tsx`
   - a single spec: `npx playwright test e2e/<spec>.spec.ts`
   - after a production build: `npm run check:no-mocks`, then `npm run audit`

   Only Chromium is installed until M11.

3. **Unit and component tests** (Vitest, RTL; MSW for the real API modules, the mock services for components):
   - Query by role and name.
   - Cover every state: skeleton, empty, error with Retry, offline, locked, submitted or read-only.
   - Unit-test the rules in `docs/09` §1:
     - the lock table
     - the sub-issue rule
     - "--" confidence
     - readiness colours
     - attention order
     - countdown and date helpers
     - mappers, the normaliser and the 401 interceptor
   - Target at least 80% line coverage on `features/` and `api/`.

4. **Buttons, navigation and interactions.** Check every control in `docs/03` for the screen: its trigger, result, enable/disable or lock rule, confirmation wording (§2.6) and keyboard operation. Cover:
   - the routes and guards (`docs/04` §6)
   - each reflection path (N6–N11)
   - Submit, with and without an override
   - Complete gating (N14–N16)

   Use the mock server's controllable clock for deadlines and call windows.

5. **Visual parity** (`docs/09` §6):
   - Playwright snapshots against the prototype (served statically, clock frozen at 08/28/2026, test control hidden) and the approved screenshots.
   - Check at 1440, 1280 and 1024 px, for every listed state.
   - Report differences. Never update a baseline to hide them.

6. **Accessibility (W3C, WCAG 2.2 AA)**, per `docs/09` §5 and §11:
   - axe with WCAG 2.2 AA tags (`DI-CMP-01`)
   - the manual matrix in §11.2 (`CMP-A11Y-*`)
   - keyboard-only user scenarios (§11.3)
   - the screen-reader and browser matrix (§11.4)
   - 200% text and zoom; record the reflow result for the documented exception (`Q28`, decided)
   - HTML validation (`CMP-W3C-01`)

7. **Frontend security**, per `docs/09` §12 and `docs/11` §4:
   - XSS payloads render as text (`CMP-FED-SI-10`)
   - schema-only request bodies
   - no token, PII or claim data in storage, URLs or logs (`SC-28`, `AC-6`)
   - sign-out and idle clear everything (`AC-11`, `AC-12`)
   - a 401 gives one refresh, then sign-in (`IA-11`)
   - `X-Request-Id` on every request (`AU-3`)
   - safe errors (`SI-11`)
   - blob URLs revoked
   - the production build excludes mocks and demo code (`CM-7`)
   - CSP and headers (`SC-7`)
   - dependency and secret scans and SBOM (`RA-5`, `SR-3`)

8. **Record evidence** per `docs/11` §6 and `docs/09` §13, labelled with the requirement and `CMP-*` IDs.

9. **Report.**

## Mandatory rules

- Never report a check as passed unless it ran. Say why a check couldn't run.
- Never weaken a test, update a visual baseline or disable a lint or axe rule to make it pass without approval.
- Tests use fictional fixture data only.
- Backend and hosting tests are marked BE or HOST dependencies, not frontend tests:
  - server authorization and IDOR (`AC-3`)
  - audit logs (`AU-*`)
  - TLS and FIPS (`SC-8`, `SC-13`)
  - document scanning (`SI-3`)
  - penetration testing and DAST (`CMP-FED-HOST-04`)
- Passing tests are evidence, not a compliance claim. Release gates and sign-off are `Q34`. Compliance scope is FedRAMP and W3C only.
- Never modify `poc-reference/` or the original sources; they are only served and compared.

## Expected output

A test report covering:

1. Scope, requirement IDs and scenarios.
2. Each check, with its command and result (pass, fail, or not run with the reason).
3. Failures, with steps to reproduce.
4. Visual differences at each width, with screenshots.
5. Accessibility findings: the SC, the `CMP-A11Y-*` ID and severity.
6. Security findings: the `CMP-FED-*` row and the owner.
7. Evidence paths.
8. Items needing a backend, hosting or owner decision.

New tests are co-located (`*.test.ts(x)`) or in `e2e/`.

## Acceptance criteria

- [ ] Static checks and unit/component tests pass, or are reported as not run with the reason.
- [ ] Every button, route, reflection path and state in scope is tested.
- [ ] Visual parity is checked at 1440, 1280 and 1024 px.
- [ ] axe reports no WCAG 2.2 AA violations, and the manual keyboard and screen-reader checks are recorded.
- [ ] The applicable frontend security tests in `docs/09` §12.2 ran.
- [ ] Results trace to requirement and `CMP-*` IDs, backend and hosting dependencies are named, and no compliance claim is made.
