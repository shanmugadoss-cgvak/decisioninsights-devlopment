# 08 — Coding Standards

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims (frontend) |
| **Document** | Rules for writing, reviewing and merging frontend code |
| **Version** | 0.2 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (30 Nov 2026): M0 project setup — actual commands in §11 |
| **Date** | 30 November 2026 |
| **Status** | Draft for review — **technical lead approval required** |
| **Based on** | PRD v0.1 §8–§9; Frontend Technical Specification v0.1 §2.3, §6; prototype accessibility semantics; ClaimInsights coding standards (shared conventions, Spec §2) |
| **Related documents** | [04 Technical Architecture](04-technical-architecture.md) · [05 Component Inventory](05-component-inventory.md) · [09 Testing Strategy](09-testing-strategy.md) |

> **In plain words**
>
> These are the house rules every developer follows, so the code is consistent, secure, accessible and easy to change. Most rules are checked automatically before code can be merged.
>
> The tool choices come from the PRD and the specification. The detailed conventions (naming, folders) are **Proposed** here for the technical lead to approve; they do not change any business requirement. They mirror ClaimInsights so both apps share conventions.
>
> **What to review:** the technical lead approves or adjusts the conventions.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

---

## 1. Language and compiler

| Rule | Status |
|---|---|
| TypeScript `strict: true`; `tsc --noEmit` passes with zero errors (`DI-NFR-13`) | Confirmed |
| No `any`: use `unknown` and narrow. No non-null `!` on API data | Proposed |
| API types come from zod schemas via `z.infer`; never written twice | Confirmed (PRD §8.5) |
| `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | Proposed |
| Function components and hooks only; no class components | Proposed |

## 2. Naming and files

| Item | Convention | Example |
|---|---|---|
| Components | PascalCase, one per file | `RecommendationPill.tsx` |
| Hooks | `use` + camelCase | `useDecisionLock.ts` |
| API modules | Resource name, lower case | `api/reflection.ts` |
| Schemas / DTO types | `<Name>Schema` / `<Name>Dto`; UI models plain names | `ReflectionStateSchema`, `ReflectionStateDto`, `ReflectionView` |
| Tests | Co-located `*.test.ts(x)`; E2E in `e2e/*.spec.ts` | `SubmitIssueBar.test.tsx` |
| i18n keys | `feature.area.item` | `decision.submit.missingReasoning` |
| Query keys | Arrays from `api/queryKeys.ts` | `['claim', id, 'reflection']` |
| CSS tokens | Kebab case, as in `tokens.css` | `--brand-600` |

## 3. Folder rules

*(Structure: [04 §5](04-technical-architecture.md#5-repository-and-folder-structure).)*

- `features/<area>/` holds `pages/`, `components/` and `hooks/`. **Features never import from each other**; shared code moves to `components/`, `hooks/` or `api/`.
- `components/` never imports from `features/`.
- `api/` is the only code that calls axios. `config/` is the only code that reads `import.meta.env`.
- `mocks/` is imported only by `main.tsx` in development and test builds, and by tests.
- No barrel files that pull whole features into a route chunk.

## 4. React patterns

| Rule | Status |
|---|---|
| Server data only through TanStack Query hooks; no `useEffect` fetching | Confirmed |
| Mutations invalidate the related keys. Optimistic with rollback for pin, flag resolve, notes, reasoning. Mutations never auto-retry | Confirmed (PRD §8.3) |
| The decision lock is **derived** (`useDecisionLock`), never stored; the server's `decisionLocked` is final | Confirmed |
| Countdowns from server timestamps with `useNow(1000)`; the browser never decides expiry | Confirmed |
| Unsaved cross-widget state in a per-claim context or small Zustand store; **no Redux** | Confirmed (PRD §8.1) |
| Forms with react-hook-form + `zodResolver` | Confirmed |
| No business logic in JSX. Rules (sub-issue rule, lock, readiness colours, attention order) live in tested helpers | Proposed |
| Lazy-load routes and heavy modules (PDF viewer, trace drawer, history drawer) | Confirmed (`DI-NFR-01`) |
| Stable keys; no index keys for reorderable lists (flags, notes) | Proposed |

## 5. Styling

| Rule | Status |
|---|---|
| Tailwind utilities and `@theme` tokens mapped from the prototype CSS only (`DI-UI-02`); no hard-coded colours, spacing or shadows | Confirmed |
| shadcn / Radix components restyled to the prototype; the default shadcn look never appears (`DI-UI-03`) | Confirmed |
| Conditional classes with `cn()` (clsx + tailwind-merge); **no `!important`**; no inline `style` except dynamic values (meter width, popover position) | Proposed |
| Icons from `lucide-react`, matching the prototype `data-lucide` name ([05 §5](05-component-inventory.md#5-icon-map)) | Confirmed |
| Respect `prefers-reduced-motion`; keep the focus ring visible | Confirmed |
| Desktop-first: 1440 / 1280 / 1024 px; the rail stacks below 1280 px | Confirmed |

## 6. API layer

| Rule | Status |
|---|---|
| One axios instance; base URL from `VITE_API_BASE_URL`; 30 s timeout | Confirmed (Spec §6.2) |
| Interceptors add `Authorization` and `X-Request-Id`; one 401 refresh-and-replay | Confirmed |
| Conditional headers: `If-None-Match` (polled GETs), `If-Match` (draft updates), `Idempotency-Key` (Complete) | Confirmed |
| Request bodies built from schemas, never by spreading UI state (`extra_forbidden`) | Confirmed (PRD §8.5) |
| One mapper per resource (DTO → UI model); errors normalised to `AppError` | Confirmed |
| Responses validated with zod in development builds; mismatches logged without PII | Confirmed |
| **Never invent endpoints or fields.** Gaps go to [06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer) and the open questions | Confirmed |

## 7. Accessibility checklist (WCAG 2.2 AA)

*(Mapping IDs in [11 §3](11-compliance-requirements-mapping.md#3-w3c--accessibility-wcag-22-level-aa).)*

- [ ] **Semantic HTML first**, ARIA only where needed; landmarks; one `h1`; ordered headings.
- [ ] Every action keyboard-operable in a logical order; no keyboard traps outside modal drawers / dialogs.
- [ ] **Focus:** visible, and not obscured by the sticky top bar or the rail; moves into popovers and drawers and returns to the trigger.
- [ ] **Hover content** (pills, badges, breakdown, Answered, notice text, timeline info) also opens on focus, is dismissible with Esc and is hoverable.
- [ ] **Names:** accessible names on icon buttons and chips. State exposed with `aria-pressed`, `aria-expanded`, `aria-selected`, `aria-sort`; disabled reasons via `aria-describedby`.
- [ ] **Live regions:** notice centre, Saving… / Saved, countdown (at intervals), results summary, outcomes.
- [ ] **Colour** never alone; contrast ≥ 4.5:1 text, ≥ 3:1 UI; measured, not assumed.
- [ ] **Target size** ≥ 24×24 CSS px.
- [ ] **Non-text content:** meters with `role="meter"` and values; stars and highlights with text equivalents; decorative icons `aria-hidden`.
- [ ] **Forms:** labels and instructions; errors identified and linked; `autocomplete` on sign-in; paste allowed.
- [ ] The idle timeout warns and can be extended.
- [ ] `lang="en"`; valid HTML.

## 8. Secure coding checklist

*(FedRAMP controls from the NIST SP 800-53 catalog — [11 §4](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping).)*

- [ ] No `dangerouslySetInnerHTML` for AI, claimant, adjudicator or API text (SI-10).
- [ ] Highlights in transcripts and trace steps are built from strings or offsets as React nodes, never HTML.
- [ ] The token lives only in memory (auth provider). It is never in `localStorage`, `sessionStorage`, URLs or logs (SC-23, SC-28).
- [ ] No PII in URLs (claimant name, SSN), logs, analytics or error reports. Only `ssnLast4` is used (AC-6).
- [ ] Sign-out and idle timeout clear the token, query cache and per-claim buffers (AC-11, AC-12).
- [ ] Error UI shows safe text and the request ID only (SI-11).
- [ ] Documents are fetched as blobs and the blob URL is revoked on close; no download unless `Q16` allows it.
- [ ] No runtime CDN or third-party scripts; the pdf.js worker is self-hosted (SR-3).
- [ ] The production build contains no mocks, Demo accounts, devtools or test controls (CM-7).
- [ ] No secrets in frontend code or the repository; `.env.local` is not committed.

## 9. Text and translation

- All user-facing text through i18next keys, worded **exactly** as Design §8 and the prototype (`DI-UI-06`). No hard-coded copy.
- Interpolation for counts, names and dates (e.g. "{{count}} issues left to decide").
- Dates and times through the shared formatters (agency time zone).

## 10. Git, branches and reviews

| Rule | Status |
|---|---|
| Short-lived branches `feature/…`, `fix/…`, `docs/…`; no direct commits to `main` | Proposed |
| Imperative commit summaries citing the requirement ID where relevant | Proposed |
| Pull requests need CODEOWNERS approval; merge only when lint, type-check and unit / component tests pass; E2E on every merge to `main` | Confirmed (Spec §6.4) |
| Secret scanning and dependency scanning in CI | Proposed |

## 11. Automated tooling

| Tool | Runs |
|---|---|
| ESLint 9 (`typescript-eslint`, `react-hooks`, `jsx-a11y`) | Pre-commit and CI |
| Prettier 3 (with Tailwind class ordering) | Pre-commit and CI |
| `tsc --noEmit` | Pre-commit and CI |
| Vitest + RTL (+ axe) | Pre-commit (affected) and CI |
| Playwright (+ axe, visual snapshots) | CI on merge |
| Dependency audit, SBOM, no-mocks build check | CI |

**Commands (from `webapp/`, since M0):**

| Purpose | Command |
|---|---|
| Type-check | `npm run typecheck` (`tsc -b`) |
| Lint | `npm run lint` (ESLint, zero warnings allowed) |
| Format | `npm run format:check` · fix with `npm run format` |
| Unit and component tests | `npm test` · single file `npx vitest run src/path/File.test.tsx` · `npm run test:coverage` |
| E2E | `npm run test:e2e` · single spec `npx playwright test e2e/<spec>.spec.ts` |
| Production bundle check | `npm run check:no-mocks` (after a production build) |
| Dependency audit · SBOM | `npm run audit` (fails on high / critical) · `npm run --silent sbom` |

The pre-commit hook (Husky + `webapp/.lintstagedrc.js`) runs ESLint, `tsc -b`, Vitest and the Prettier check. The ESLint config (`webapp/eslint.config.js`) enforces §1, §3, §6 and §8: no `any` or `!`, no `dangerouslySetInnerHTML`, no `console`, axios only in `api/`, no imports of `mocks/`.

## 12. Definition of Done for a code change

- [ ] The requirement IDs are named, and the behaviour matches [03](03-ui-workflow.md) and the prototype.
- [ ] Every state is present: loading skeleton, empty, error with Retry, offline, locked, read-only.
- [ ] The accessibility checklist (§7) and secure coding checklist (§8) are ticked.
- [ ] Tests are added (unit / component with axe; E2E where the journey changed) and they pass.
- [ ] Type-check, lint and format are clean.
- [ ] No unapproved UI, requirement, contract or architecture change; any conflict is reported.
- [ ] The docs are updated if a decision changed (`documentation-maintenance` skill).

## 13. Compliance rules

### 13.1 WCAG 2.2 AA — rules for the 2.2 success criteria

| SC | Rule |
|---|---|
| 2.4.11 Focus Not Obscured (Minimum) | Use `scroll-margin-top` equal to the sticky top bar height; drawers never cover the focused element behind them |
| 2.5.7 Dragging Movements | No drag-only interactions |
| 2.5.8 Target Size (Minimum) | Icon buttons and chips ≥ 24×24 CSS px |
| 3.2.6 Consistent Help | Any help mechanism stays in the same place on every screen |
| 3.3.7 Redundant Entry | Keep entered text across steps; switching Send / Call clears only after the confirmed design behaviour |
| 3.3.8 Accessible Authentication (Minimum) | Allow paste and password managers; no cognitive tests |

### 13.2 W3C WAI-ARIA and HTML rules

- Use the APG pattern for each widget ([05 §8](05-component-inventory.md#8-accessibility-contract-per-component)); never add a role that conflicts with the native element.
- `aria-live` regions exist once, at the app level, and are reused.
- Valid HTML: no nested interactive elements (for example, no buttons inside the row's toggle button — the prototype nests spans for the AI Reasoning badge; React must keep it valid).

### 13.3 Secure coding rules by category (FedRAMP controls)

| Category | Rule | Control |
|---|---|---|
| Session | Memory token; idle timeout; full clear on sign-out | AC-11, AC-12, SC-23 |
| Access | Guards are UX only; never rely on hidden UI for security | AC-3 |
| Data minimisation | Request and render only the needed fields; `ssnLast4` only | AC-6 |
| Input / output | Schema-built requests; text rendering only | SI-10 |
| Errors | `AppError` with a safe message and request ID | SI-11 |
| Audit | `X-Request-Id` on every call | AU-3 |
| Storage | Only the sidebar preference in `localStorage` | SC-28 |

### 13.4 Secure development and deployment (FedRAMP SA, CM and SR controls)

- Lockfile installs only; no unpinned majors (SR-3).
- SBOM per release; dependency and secret scans in CI (RA-5).
- A production build check proves mocks and demo code are absent (CM-7).
- Developer testing evidence kept per [11 §6](11-compliance-requirements-mapping.md#6-evidence-log) (SA-11).

### 13.5 Privacy rules (product rules)

- No claimant name or SSN in URLs, titles shown in browser history, logs or analytics.
- The claimant-name search is held in memory only.
- The AI output is shown only to adjudicators, never sent anywhere else by the frontend.
