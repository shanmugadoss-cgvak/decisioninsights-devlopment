---
name: react-development
description: Build DecisionInsights adjudicator React + TypeScript features (screens, routes, guards, hooks, server state, the reflection-question workflow and decision lock, per-issue decisions and Complete, JWT auth) following the architecture in docs/04 and the standards in docs/08, with WCAG 2.2 AA and FedRAMP-mapped secure coding built in. Use when implementing or changing a feature, route, page, hook or app-level setup, once the project owner has approved starting development. Not for the Python backend.
argument-hint: "[feature or milestone, e.g. 'M4 Dashboard' or 'M9 Reflection Questions']"
---

# React development

## Objective

Implement one approved feature at a time in the planned architecture:
- React 19, TypeScript strict, Vite, React Router 7
- TanStack Query 5 for server data
- shadcn/ui on Tailwind 4, restyled to the prototype
- mocks first

Keep UI, services, types and logic separate, and build accessibility and security in from the start.

## When to use

- When implementing a milestone or feature from `docs/10-development-roadmap.md` (`M0`–`M13`) once the project owner says it may start.
- When adding routes, guards, providers, feature hooks or state handling.
- **Not** for scaffolding the app before development is approved. **Not** for the Python backend.

## Steps

1. **Confirm the go-ahead and scope.**
   - Name the milestone and the requirement IDs: `DI-FR-*`, `DI-UI-*`, `DI-NFR-*` (`docs/02`).
   - Check the open questions that affect it (`docs/10` §3, `docs/01` §10). If a blocking question is unanswered, stop and ask.
   - The app lives in `webapp/` in this repository (`Q27`, decided; `docs/04` §5). Working defaults for unanswered questions are in `docs/01` §9.1 (A10–A12); label anything built on them as Assumption.

2. **Read the sources.**
   - `docs/02` §4: requirements and acceptance criteria.
   - `docs/03`: buttons, states, messages.
   - `docs/04`: §5 folders, §6 routes, §7 state and polling, §7.3 lock and countdowns, §8 mocks, §9 auth, §10 security, §11 accessibility.
   - `docs/05`: components.
   - `docs/06`: endpoints.
   - `docs/07`: models and validation.
   - `docs/08`: standards.

3. **Plan the feature.** List the following, then share the plan before large changes:
   - the files under `webapp/src/features/<area>/`
   - the shared components it reuses (`component-development` skill)
   - the API modules and hooks it needs (`api-mock-development` skill)
   - its query keys (`docs/04` §7.1)
   - its states: skeleton, empty, error with Retry and request ID, offline, locked, read-only

4. **Implement.**
   - TypeScript strict, with no `any` and no `!` on API data.
   - Server data only through TanStack Query hooks.
   - Mutations invalidate their related keys. Pin, flag resolve, notes and reasoning are optimistic with rollback. Mutations never auto-retry.
   - Forms use react-hook-form with `zodResolver`.
   - Routes and heavy modules are lazy-loaded.
   - Guards are for user experience only.
   - Unsaved cross-widget state goes in a per-claim context or a small Zustand store. **No Redux.**
   - Decision drafts autosave 800 ms after the last change with `If-Match` (`docs/04` §7.4).
   - All copy goes through i18next keys. Features never import from each other.

5. **Apply the DecisionInsights rules.**
   - **The decision lock** is derived by `useDecisionLock` from the reflection query, using the lock table (`docs/03` §2.5). It is never stored, and the server's `decisionLocked` is final.
   - **Countdowns** come from server timestamps with `useNow(1000)`. The browser never decides that a deadline has passed.
   - **The AI never decides** (`docs/02` §7.3). Submit per issue and Complete are explicit actions, and overrides are recorded (`DI-FR-DC-19`).
   - **A completed claim opens read-only.**

6. **Apply accessibility (WCAG 2.2 AA)** per `docs/08` §7 and §13.1, and `docs/04` §11:
   - landmarks and one `h1`
   - focus moves on route change
   - polite live regions
   - drawer and dialog focus management (`CMP-A11Y-20`)
   - hover details also on focus (`-13`)
   - idle warning with extension (`-16`)

7. **Apply secure coding** (`docs/08` §8 and §13.3; `docs/11` §4):
   - Memory-only token; one silent refresh, then re-authentication (`CMP-FED-IA-11`).
   - Sign-out and idle clear everything (`AC-11`, `AC-12`).
   - No PII in URLs or storage; only `ssnLast4` (`SC-28`, `AC-6`).
   - Text rendered as text (`SI-10`). Safe errors with the request ID (`SI-11`).
   - The production build has no mocks, Demo accounts or devtools (`CM-7`).

8. **Test and validate** with the `testing-and-validation` skill.

9. **Report** what was built, the IDs covered, the tests added, any deviations and any new questions. Use the `documentation-maintenance` skill if the docs need updating.

## Mandatory rules

- Follow CLAUDE.md and `docs/08`. Work one feature at a time and make no unrelated changes.
- Ask for approval before changing UI behaviour, business requirements, API contracts or architecture.
- Don't invent requirements, endpoints or fields. Use only what `docs/06`–`docs/07` define, through the `api-mock-development` skill.
- `api/` is the only code that calls axios. Never hard-code API URLs.
- Preserve the approved UI (`ui-preservation` skill). Report accessibility conflicts; don't silently change the design.
- Controls met by the backend or hosting are not frontend work: AU logging, SC-8 / SC-13 cryptography, AC-3 / AC-6 server authorization and assigned claims, SI-3 scanning, SI-12 retention. Name the owner (`docs/04` §15.2); never claim them.
- Compliance scope is FedRAMP and W3C only. Don't add Section 508, ADA, OWASP or NH/NHES requirements, and never claim compliance.
- Never modify `poc-reference/` or the original sources. Never implement the Python backend.

## Expected output

- Feature code in the planned folders, with co-located tests.
- A plain-language summary covering:
  - the requirement IDs implemented
  - the accessibility and security measures, with their `CMP-*` IDs
  - what depends on the backend or hosting
  - deviations and open questions
  - the test results

## Acceptance criteria

- [ ] Type-check, ESLint (including `jsx-a11y` and `react-hooks`) and Prettier pass.
- [ ] Every state exists: skeleton, empty, error with Retry, offline, locked, read-only.
- [ ] Server data flows only through `api/` and TanStack Query.
- [ ] The decision lock and deadlines derive from server state only.
- [ ] No token or PII is in storage or URLs, and sign-out clears state.
- [ ] Component tests include axe with no WCAG 2.2 AA violations, and the keyboard path works.
- [ ] Requirement IDs and `CMP-*` IDs are listed; the UI matches the prototype or the differences are reported.
