---
name: api-mock-development
description: Build the centralized DecisionInsights API layer (one axios client, interceptors, per-resource modules, zod schemas, DTO-to-UI mappers, error normaliser) and the service-level mock layer and fixtures (MSW in tests), matching docs/06 (API contracts) and docs/07 (data models) so each resource can switch from mock to the real Python BFF without UI changes, using only fictional data. Use when adding or changing an API module, schema, mapper, mock service or fixture, switching a resource to real, or recording a backend gap. Never invents endpoints or fields.
argument-hint: "[resource, e.g. queue, claim, flags, reflection, decision, history]"
---

# API and mock development

## Objective

Provide one central, typed and validated API layer, backed by mocks that behave like the server (`docs/04` §8). Moving a resource from mock to the real Python BFF must touch only its `api/` module and mapper, never the screens.

## When to use

- When creating or changing `api/*.ts`, `types/` schemas, mappers or `mocks/` services, server state and fixtures.
- When the backend delivers or changes an endpoint and a resource moves from mock to real (milestone M12).
- When the UI needs data that no documented contract provides.

## Steps

1. **Classify the endpoint** using `docs/06-api-contracts.md`.
   - **Documented, Proposed:** every endpoint in §4. None is backend-confirmed yet. Where the Spec and PRD differ, follow `docs/06` §5.
   - **Backend-design differences:** `docs/06` §7 (lock, per-issue decisions and Clear, 7-day expiry, fact codes, quality ratings — `Q20`–`Q25`). Mock what the docs describe and keep the question open.
   - **Missing:** anything in neither. Stop: add it to `docs/06` §8 (gaps) and `docs/01` §10 via the `documentation-maintenance` skill. Never invent it.

2. **Define schemas** in `types/` with zod, from `docs/07`:
   - §1 DTOs and §1.1 additions
   - §2 enumerations
   - §3 UI models
   - §5 validation

   Name schemas `<Name>Schema` and DTO types `<Name>Dto`, and derive types with `z.infer`. Keep the enumerations exact (`RqStatus`, `Recommendation`, `FactStatus`, `ConfidenceBand`). A null confidence stays null; the UI shows "--".

3. **Write the API module**: one module per resource (`docs/04` §5), using the single axios instance.
   - **Base URL and timeout:** `VITE_API_BASE_URL` + `/api/v1/adjudicator`, 30 s.
   - **Interceptors** add `Authorization` (from the auth provider) and an `X-Request-Id` UUID (`CMP-FED-AU-3`), and do one 401 refresh-and-replay (`IA-11`).
   - **Conditional headers:** `If-None-Match` on polled GETs, `If-Match` on drafts, `Idempotency-Key` on `POST {claim}/determination`.
   - **Request bodies** are built from schemas; the API rejects unknown fields (`SI-10`).
   - **Error normalisation:** turn FastAPI `{"detail": …}`, validation arrays and the `{ error: { code, message, details, traceId } }` envelope into `AppError`, with safe messages only (`SI-11`). Status handling follows `docs/06` §3.
   - **Mappers:** one per resource (`docs/07` §4). The wire casing is gap G1.
   - **Claimant data:** only `ssnLast4`; the claimant-name filter never appears in browser URLs.

4. **Write the mocks** in `mocks/` (`docs/04` §8.2):
   - **Design (since M3):** screens call `api.<resource>.<operation>()` (`api/index.ts`). Each resource has a real module and a mock service with the **same interface**; `createMockServices` installs the mocks per resource. MSW is used **only in tests**, to test the real modules over HTTP (`setupServer`).
   - `services/<resource>.mock.ts` (the in-memory mock "server"), `scenario.ts` and `simulate.ts` (scenarios, latency, `mockHttpError`), `fixtures/provisional/` and `fixtures/placeholder/`, and `dev/` for any development-only control (none yet; each needs a marker in `scripts/check-no-mocks.mjs`). A controllable clock is added with the first time-based rules (M9).
   - **The mock server owns the rules:**
     - the reflection status machine
     - `deadlineAt` and `callWindowEndsAt`
     - the attempt limit and auto-close
     - `decisionLocked`
     - draft versions (`ETag` / 412)
     - submit validation (422)
     - idempotent Complete (409)
     - a simulated claimant reply

     **Never fake these in the UI.**
   - **Fixture labels:** documented shapes start with `// PROVISIONAL — shape not confirmed by backend (docs/06 §4)`. Shapes behind gaps G4–G9 are marked `PLACEHOLDER`.
   - **Scenarios** cover the golden path and N1–N24 in `docs/09` §4. The switch settings are `VITE_API_MODE`, `VITE_API_MOCK_RESOURCES`, `VITE_MOCK_SCENARIO` and `VITE_MOCK_LATENCY_MS` (names Proposed, `docs/04` §8.3), plus `VITE_MOCK_REFLECTION_REPLY_MS` (when the mock claimant answers, M9a). Add each new scenario name to `mocks/scenario.ts` and `.env.example`.

5. **Keep data fictional** (`docs/09` §3):
   - The Paul Nader claim and the 8 queue claimants, with prototype wording.
   - **No prototype contradictions** in the main claim (`docs/02` §9.3, `Q30`). Until `Q30` is answered, keep the one named scenario `date-anomaly` (A11, N24).
   - **Dates relative to today** (`R9`).
   - Obviously fake IDs, masked SSNs and `example.com` addresses. Never real PII, credentials or tokens.

6. **Keep mocks out of production.** App code never imports `mocks/` (lint rule; only `main.tsx`, tests and `src/test/` may). `main.tsx` loads them with a dynamic import only when a resource is mocked, which `config/env.ts` allows only in development. `npm run check:no-mocks` proves their absence from a production build (`CMP-FED-CM-7`).

7. **Contract checks.** Validate real responses with the same schemas in development builds, and log mismatches without PII.

8. **Test** the mappers, the normaliser, the interceptors and each scenario (`testing-and-validation` skill).

## Mandatory rules

- **Never invent endpoints, paths, fields, status codes or shapes.** Gaps go to `docs/06` §8 and the open questions (`Q11`, `Q13`, `Q14`, `Q20`–`Q25`, `Q31` already exist).
- Never implement the Python backend.
- `api/` is the only network layer. Never hard-code URLs in the UI.
- Tokens stay in memory only. No PII in URLs, logs or browser storage (`docs/07` §7, §9).
- Server-side controls belong to BE or HOST (`docs/04` §15.2, `docs/06` §10):
  - assigned-claim authorization (AC-3, AC-6)
  - audit (AU-2/3/12)
  - TLS and FIPS (SC-8, SC-13)
  - document scanning (SI-3)
  - retention (SI-12, `Q18`)

  Never claim them for the frontend.
- Compliance scope is FedRAMP and W3C only. Don't add Section 508, ADA, OWASP or NH/NHES rules.
- Changing a documented contract needs approval and a docs update (`documentation-maintenance` skill). Never edit the original sources or `poc-reference/`.

## Expected output

- API modules, schemas, mappers, the mock server, handlers and fixtures, each labelled PROVISIONAL or PLACEHOLDER.
- A summary covering:
  - the endpoints covered and their status
  - the scenarios available
  - gaps and questions raised
  - the `CMP-FED-*` controls supported, with the BE and HOST dependencies

## Acceptance criteria

- [ ] Every endpoint used is in `docs/06` §4. Nothing is invented.
- [ ] Fixtures are labelled, fictional, internally consistent and dated relative to today.
- [ ] Every request carries `X-Request-Id`, the conditional headers are used where required, bodies are schema-built and errors normalise to `AppError`.
- [ ] Responses are validated in development, and mappers produce the `docs/07` UI models.
- [ ] Reflection status, lock and deadlines come from the mock server, never from UI timers.
- [ ] `mocks/` is excluded from production, and the scenarios cover the golden path and N1–N24.
