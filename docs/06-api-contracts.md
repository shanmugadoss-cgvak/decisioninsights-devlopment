# 06 — API Contracts

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | Frontend ↔ Python adjudicator API (BFF): endpoints, conventions, errors, InsightPackage mapping, mocks and gaps |
| **Version** | 1.4 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (1 Dec 2026): M3 Sign in — the auth shapes the app now uses are listed (§4.1), still PROVISIONAL under G2; mocks are service-level in the browser and MSW in tests (§9) · 0.3 (1 Dec 2026): M4 Dashboard — queue shapes in use, PROVISIONAL (§4.2, G3); queue mocks and scenarios (§9) · 0.4 (1 Dec 2026): M5a — claim file, reflection summary and flag shapes in use, PROVISIONAL / PLACEHOLDER (§4.3, G4); claims mocks (§9) · 0.5 (1 Dec 2026): M5b — conversation (PLACEHOLDER, G5), documents and conclusion (PROVISIONAL, G6) shapes in use (§4.3) · 0.6 (1 Dec 2026): M6 — issue fields (PROVISIONAL; facts and conclusion PLACEHOLDER, G6) and notes shapes in use (§4.3) · 0.7 (1 Dec 2026): M7 — analysis shape in use (§4.4, PLACEHOLDER, G6; policies inside the package) · 0.8 (1 Dec 2026): M8a — timeline, evidence and reflection question shapes in use (§4.3; PLACEHOLDER parts under G10) · 0.9 (1 Dec 2026): M8b — claimant history shape in use (§4.7, PLACEHOLDER, G9) · 1.0 (2 Dec 2026): M8c — document content endpoint in use (§4.3) · 1.1 (2 Dec 2026): M9a: the reflection shapes and calls in use (§4.5, PROVISIONAL / PLACEHOLDER) · 1.2 (2 Dec 2026): M9b: contact-attempts and handled in use (§4.5); G10 adds call_back_by and max_call_attempts · 1.3 (2 Dec 2026): §4.6 decision calls in use (M10a, PLACEHOLDER); G7 adds the draft fields and limits · 1.4 (2 Dec 2026): §4.6 determination in use (M10b, PLACEHOLDER); G8 updated |
| **Date** | 1 December 2026 |
| **Status** | Draft for review — **backend developer review required** |
| **Based on** | Frontend Technical Specification v0.1 §5; PRD v0.1 §8.5 and §11; Reading Guide (backend design and "Differs from our design" items) |
| **Related documents** | [04 Technical Architecture](04-technical-architecture.md) · [07 Data Models](07-data-models.md) · [09 Testing Strategy](09-testing-strategy.md) |

> **In plain words**
>
> The frontend (what the adjudicator sees) and the backend (the Python server) talk through **API calls**. This document lists every call the screens need.
>
> **Important:** unlike ClaimInsights, there is **no captured, backend-confirmed contract** for this API yet. Every call below is written in the Technical Specification or the PRD, so all of them are **Proposed**. Where the two documents suggest different designs, both are shown.
>
> The Reading Guide also shows where the backend's own design does not yet match the screens (Section 7).
>
> **What to review:** the backend developer confirms or corrects every endpoint and closes the gaps in Section 8.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

---

## 1. Summary

| Group | Endpoints | Status |
|---|---|---|
| Authentication | `POST /auth/login`, `/auth/refresh`, `/auth/logout` | Proposed (PRD §8.5–§8.6) |
| Identity and queue | `GET /me`, `GET /queue/summary`, `GET /queue`, `PUT` / `DELETE /me/pinned-claims/{claimId}` | Proposed (Spec §5.3) |
| Claim file | `GET {claim}`, `/conversation`, `/documents`, `/documents/{docId}/content`, `/flags`, flag resolve, `/notes` | Proposed (Spec §5.4) |
| Analysis | `GET {claim}/issues/{area}/analysis`, policy clause lookup | Proposed (PRD §8.5, `Q11`) |
| Reflection | `GET {claim}/reflection`, questions, send, contact-attempts, handled, proceed-without, close, responses-viewed | Proposed (Spec §5.5, PRD §8.5) |
| Decision | `GET {claim}/decision`, issue draft `PUT`, reasoning, accept, submit, `POST {claim}/determination` | Proposed (Spec §5.6, PRD §8.5) |
| History | `GET /claimants/{claimantId}/history` | Proposed (Spec §5.4, PRD §8.5) |

`{claim}` = `/claims/{claimId}`. Every path is relative to the base path in §2.

## 2. Conventions

*(Spec §5.1 — Proposed.)*

- **Base URL:** `{VITE_API_BASE_URL}/api/v1/adjudicator`, served by the CG-VAK BFF. The browser never calls the POC `/v1` endpoints directly.
- **JSON:** UTF-8; ISO-8601 UTC timestamps; opaque string IDs.
- **Field naming:**
  - The Spec §5.2 types are written in camelCase.
  - PRD §8.5 says the Python API uses **snake_case DTOs**, mapped to camelCase UI models in one mapper per resource.
  - **The wire casing is a gap (§8 G1).** Mappers absorb either.
- **Strict requests:** the Python API rejects unknown fields (`extra_forbidden`), so request bodies are built from zod schemas, never by spreading UI state.
- **Headers:**

| Header | When |
|---|---|
| `Authorization: Bearer <token>` | Every request (the BFF validates the token and the role) |
| `X-Request-Id: <uuid>` | Every request |
| `If-None-Match` | Polled GETs (`{claim}`, `{claim}/reflection`) |
| `If-Match: <version>` | Decision draft updates |
| `Idempotency-Key` | `POST {claim}/determination` |

- **Error envelope:** Spec §5.1 uses `{ "error": { "code", "message", "details?": [{ "field?", "issue" }], "traceId" } }`. PRD §8.5 also expects FastAPI `{"detail": …}` and validation arrays. One interceptor normalises all of them into one `AppError` ([07 §3](07-data-models.md#3-ui-models)).
- **The claimant-name filter** is a query parameter, so the BFF must not log query strings in full.

## 3. Status codes and frontend handling

*(Spec §5.1 — Proposed.)*

| Status | Frontend handling |
|---|---|
| 200 / 201 / 204 | Success |
| 304 | Keep the cached data |
| 400 / 422 | Map `details[].field` to form fields; otherwise show `message` |
| 401 | One silent token renewal and replay; if that fails, sign in again |
| 403 / 404 | Access-denied or not-found screen |
| 409 | State conflict (decision locked, request already closed, determination already issued, round limit): refetch and explain |
| 412 | Draft version mismatch: refetch the draft and reapply the local buffer if it is still dirty |
| 423 / 429 | Sign-in retry hint (`DI-FR-LG-04`); otherwise a toast |
| 5xx | Toast; idempotent GETs retried twice with backoff; mutations never auto-retry |

## 4. Endpoints

Request and response types are in [07](07-data-models.md).

### 4.1 Authentication and identity

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `POST /auth/login` | `{ email, password }` | 200 `{ accessToken, user }` + refresh cookie | Proposed (PRD §8.6). Shape TBD (§8 G2). 401 wrong credentials; 423 locked; 429 rate-limited |
| `POST /auth/refresh` | refresh cookie | 200 `{ accessToken }` | Proposed |
| `POST /auth/logout` | — | 204 | Proposed |
| `GET /me` | — | 200 `Adjudicator` | Spec §5.3 — name, initials, email, roles, time zone |

**Shapes in use since M3 — PROVISIONAL (G2, not confirmed by the backend).** Defined once in `webapp/src/types/api/auth.ts`; the mapper in `webapp/src/api/mappers/auth.ts` absorbs any rename. Base path `/api/v1/adjudicator`.

| Call | Body sent / received (snake_case, as the PRD DTO convention) |
|---|---|
| `POST /auth/login` | Sends `{ email, password }` (no other fields). Receives `{ access_token, user }` |
| `POST /auth/refresh` | Sends nothing (the HttpOnly cookie). Receives `{ access_token }` |
| `POST /auth/logout` | Sends nothing. Any 2xx |
| `GET /me` | Receives `{ id, name, initials, email, roles[], time_zone }`. Only `roles` containing `adjudicator` gets in |

Cookies are sent only on `/auth/*` calls (`withCredentials`). A 401 on any other call triggers one refresh and one retry; `/auth/*` calls never refresh.

### 4.2 Queue (Dashboard — DEV)

| Method & path | Request | Response |
|---|---|---|
| `GET /queue/summary` | — | 200 `QueueSummary` |
| `GET /queue` | Query: `tab` (`all` / `new` / `in_progress` / `completed` / `pinned`), `claimId`, `claimant`, `q`, `priority`, `dueFrom`, `dueTo`, `filedFrom`, `filedTo`, `sort` (`name`, `claimId`, `priority`, `status`, `due`, `confidence`; prefix `-` for descending), `page`, `pageSize` (**5** per PRD; Spec says 10) | 200 `QueuePage` (items, page, pageSize, total, counts per tab) |
| `PUT /me/pinned-claims/{claimId}` | — | 204 |
| `DELETE /me/pinned-claims/{claimId}` | — | 204 |

**Shapes in use since M4 — PROVISIONAL (G3).** Defined in `webapp/src/types/api/queue.ts`; the mapper `api/mappers/queue.ts` is the only code that knows these names.

- `QueueSummary`: `assigned`, `due_today`, `due_today_high_priority`, `in_progress`, `in_progress_avg_age_days`, `completed_today`, `last_completed_at` (ISO or null).
- `QueueItem`: `claim_id`, `claimant { id, name, ssn_last4 }` (exactly four digits; anything else is rejected as a contract error), `priority`, `status`, `due_at`, `filed_at`, `filed_on_time`, `issue_label`, `benefit_week_ending`, `claim_amount { amount, currency: "USD" }`, `employer_name`, `confidence` (0–100 or null), `confidence_band`, `document_count`, `latest_note`, `pinned`.
- `QueuePage`: `items`, `page`, `page_size`, `total`, `counts { all, new, in_progress, completed, pinned }` for the current search and filters.
- `GET /queue` query (names as listed above): empty values are left out; dates are `YYYY-MM-DD` in the agency time zone; `sort` is a key with an optional `-`; `pageSize` 5. The claimant name goes to the API only, never into the browser address bar.
- If the API returns a page past the end, the screen shows the page the API returns.
- Claim Adjudication uses two `GET /queue` calls (`tab=in_progress` and `tab=new`, `sort=due`, `pageSize=1`) until a "next claim" endpoint is decided (`Q1`, A10).

### 4.3 Claim file

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `GET {claim}` | `If-None-Match` | 200 `ClaimFile` with `ETag`, or 304 | Includes issues, glance, readiness, conclusion, timeline, evidence, provenance, `readOnly` |
| `GET {claim}/conversation` | — | 200 `{ messages: Turn[] }` | Turns with issue areas; the fact lines per answer need a shape (§8 G5) |
| `GET {claim}/documents` | — | 200 `ClaimDocument[]` | — |
| `GET {claim}/documents/{docId}/content` | — | 200 binary, original `Content-Type`, `Content-Disposition: inline` | Fetched as a blob with the bearer token |
| `GET {claim}/flags` | — | 200 `Flag[]` | — |
| `POST {claim}/flags/{flagId}/resolve` | `{ outcome: "resolved" \| "no_resolution_needed", note?: string ≤ 200 }` | 200 `Flag`; 409 if already closed | Optimistic in the UI |
| `GET {claim}/notes` | — | 200 `Note[]` (newest first) | — |
| `POST {claim}/notes` | `{ tag: NoteTag, text }` — ≤ 500 characters (general and issue notes) or ≤ 2000 (decision notes) | 201 `Note` | — |

**Shapes in use since M5a — PROVISIONAL / PLACEHOLDER.** Defined in `webapp/src/types/api/claims.ts`; the mapper `api/mappers/claims.ts` is the only code that knows these names.

- `GET {claim}` (PROVISIONAL): `claim_id`, `status`, `read_only`, `claimant { id, name }`, `week_ending`, `filed_at`, `glance { reported_circumstance, critical_facts, unresolved_facts, documents_required, documents_received }`, `readiness { overall_percent }`, `issues [{ area, label, decision }]`. **PLACEHOLDER (G4, `Q4`, `Q24`):** `glance.conversation_quality` / `document_quality` `{ score 1–5, label }` and `readiness.issues [{ area, label, facts, documents, questions: { got, of }, percent }]`.
- `GET {claim}/reflection` (PROVISIONAL, subset): `status`, `decision_locked`, `last_audit { action, at }`. Action codes in use: `sent`, `handled`, `proceeded`, `received`, `deadline_expired`, `follow_up`, `closed_deadline`, `closed_call_window` (to confirm, G7).
- **Since M8a:** `GET {claim}` adds `timeline [{ id, from, to, text, collected_at, source }]` and `evidence [{ description, required, received, complete }]` (PROVISIONAL, `docs/07` §1). `GET {claim}/reflection` adds `suggested [RqQuestion]`, `rounds [{ round, channel, sent_at, questions [RqQuestion] }]` with `RqQuestion = { id, text, origin, follow_up, state, answer }` (PROVISIONAL), plus `how_proceeded` and, on the answer, `source` (claimant / call) and `documents` (names) — **PLACEHOLDER, G10**.
- `GET {claim}/flags` and the resolve response (PROVISIONAL): `id`, `severity`, `title`, `text`, `state`, `resolution { note, by { name, initials }, at }`.
- `POST {claim}/flags/{flagId}/resolve` body: `outcome`, plus `note` (1–200 characters) only when resolving with a note.
- **Since M5b:** `GET {claim}` adds `conclusion { headline, paragraphs[] }` (PROVISIONAL, G6: headline = "Overall Conclusion", paragraphs = "Review Claim Summary").
- `GET {claim}/conversation` (**PLACEHOLDER, G5**): `{ messages: [{ id, sender: "assistant" | "claimant", text, at, highlights: [{ start, end, issue }], facts: [{ issue, label, value, gap, sources: [{ kind: "conversation" | "document" | "none", name }] }] }] }`. Highlights are character ranges into `text`; issues `ABLE` / `AVAILABLE` / `REFUSAL`.
- `GET {claim}/documents` (PROVISIONAL): `[{ id, file_name, mime_type, size_bytes (null for the transcript), received_at, kind }]`.
- **Since M8c:** `GET {claim}/documents/{docId}/content` (PROVISIONAL) is in use: `api.claims.getDocumentContent` fetches the file as a `Blob` with the bearer token and keeps the server's `Content-Type` (PDF or image). A 404 or 403 shows the error panel with Retry in the viewer. The transcript document is shown from `GET {claim}/conversation`, so its content endpoint is not called (to confirm with the backend developer: whether the transcript has a file at all). The mock serves fictional PLACEHOLDER files.
- **Since M6:** each `GET {claim}` issue adds `short_label`, `claimant_answer` and `ai_finding` (true / false / null), `subtype { code, label }` or null, `recommendation` (`allow` / `deny` / `no_issue` / `insufficient_basis`), `confidence` (0–100 or null), `conversation_turn_ids[]` and `document_ids[]` (PROVISIONAL). **PLACEHOLDER (G6):** `facts [{ question, answer | null, status, evidence | null, confidence | null }]` and `conclusion { headline, text, reason, key_findings [{ title, detail }] }`.
- `GET {claim}/notes` (PROVISIONAL): `[{ id, tag, text, author { name, initials }, created_at }]`, newest first. `POST {claim}/notes` body: `{ tag, text }` only, text trimmed, 1–500 characters (issue notes use the issue area as `tag`); 201 with the `Note`. Decision notes (≤ 2000) come at M10.

### 4.4 Analysis

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `GET {claim}/issues/{area}/analysis` | — | 200 analysis (facts with IDs, status and notes, evidence chips, policies; findings; trace steps) | **Proposed (PRD §8.5, `Q11`)**. Not in Spec §5. Shape PLACEHOLDER until agreed (§8 G6) |
| Policy clause lookup | e.g. by policy ID | Clause text with relied-on spans | Proposed; path TBD (§8 G6) |

**Shape in use since M7 — PLACEHOLDER (G6, `Q11`).** Defined in `webapp/src/types/api/claims.ts` (`IssueAnalysisSchema`); built from the prototype's Analysis sample. One self-contained package per issue:

- `area`, `confidence` (0–100 or null)
- `facts [{ ref, question, value, status (established / partial / disputed / missing), note, confidence, sources [{ kind: conversation | document, ref }], message_ids, evidence_ids, stances [{ evidence_id, stance: supports | contradicts | partial }], policy_ids }]`
- `findings [{ id, number, title, fact_refs, lead_fact_ref, policy_id, evidence_ids, confidence, reasoning }]`
- `messages [{ id, asked, text, at, highlights [{ start, end }] }]` — the claimant's words, verbatim
- `evidence [{ id, source { type, name, short }, file_name, location, missing, dated_at, date_flag, text, highlights }]` — `date_flag` is the server's reason a document date is outside the claim period
- `policies [{ id, title, chunk, section, text, highlights }]`

The policy clauses a package cites come **inside** it, so the separate policy-clause lookup (path TBD) is not needed by the screens yet.

### 4.5 Reflection questions

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `GET {claim}/reflection` | `If-None-Match` | 200 `ReflectionState`, or 304 | Polled every 30 s while `sent` or a call window is open |
| `POST {claim}/reflection/questions` | `{ text }` | 201 `RqQuestion` (origin `adjudicator`) | The backend design needs a fact code (`Q23`) |
| `DELETE {claim}/reflection/questions/{qid}` | — | 204; 409 unless an unsent adjudicator question | — |
| `POST {claim}/reflection/send` | `{ questionIds: string[] }` | 200 `ReflectionState` (`sent`, `deadlineAt` set); 409 if the round limit is reached | No confirmation in the UI |
| `POST {claim}/reflection/contact-attempts` | Spec: `{ outcome: "no_answer", note?: string }`. **PRD: `{ outcome: "no_answer", messageLeft: true, note?: string ≤ 300 }`** | 200 `ReflectionState` (the first attempt sets `callWindowEndsAt`) | Attempt limit 2, server setting |
| `POST {claim}/reflection/handled` | `{ answers: [{ questionId, answer }] }` (every answer required) | 200 `ReflectionState` (`handled`) | Save Responses |
| `POST {claim}/reflection/proceed-without` | — | 200 `ReflectionState` (`proceeded`) | Skip Questions; audited |
| `POST {claim}/reflection/close` | — | 200 `ReflectionState` (`closed`); allowed only when `deadline_expired` or the call window has expired, otherwise 409 | Spec manual close. **Design v1.3 closes automatically on the server**, so the UI does not call this (§5) |
| `POST {claim}/reflection/responses-viewed` | — | 204 (Proposed) | **PRD §8.5, `Q13`**: clears the NEW highlight |

**Since M9a** (PROVISIONAL; the fields marked PLACEHOLDER wait on G10 / `Q13`): `GET {claim}/reflection` returns the full state: `status`, `decision_locked`, `last_audit`, `max_rounds`, `current_round`, `sent_at`, `deadline_at`, `call_window_ends_at`, `suggested[]`, `rounds[] { round, channel, sent_at, questions[] }`, `contact_attempts[]`, `how_proceeded`, `responses_viewed` (PLACEHOLDER) and `close_reason` (`deadline` / `call_window`, PLACEHOLDER). In use: `POST …/questions` with `{ text }` (trimmed, 1–500 characters, no fact code until `Q23`), `DELETE …/questions/{qid}`, `POST …/send` with `{ question_ids }` (at least one), `POST …/proceed-without` and `POST …/responses-viewed`. Request bodies are built from strict schemas. A 409 shows "The reflection questions changed elsewhere. The latest status is shown." and the latest state is fetched. `If-None-Match` / 304 is not used yet. Not yet called at M9a: `contact-attempts` and `handled` (in use since M9b, below) and `close` (Design v1.3 closes automatically).

**Since M9b** (PROVISIONAL; the new fields are PLACEHOLDER under G10): `ReflectionState` adds `call_back_by` (the call-back deadline the next unanswered call would set; once a window is open, that window's end; `null` outside `need_review`) and `max_call_attempts` (the attempt limit, a server setting). With them the browser never counts business days or applies the limit itself. In use: `POST …/contact-attempts` with `{ outcome: "no_answer", message_left: true, note? }` (note trimmed, at most 300 characters, left out when blank) and `POST …/handled` with `{ answers: [{ question_id, answer }] }` (at least one; each answer trimmed and required, at most 2,000 characters, **Proposed**). Both bodies come from strict schemas, both return `ReflectionState`, and a 409 (limit reached, or the step moved on) shows the M9a message. The server sets the call window on the first unanswered call, keeps it for later ones, clears it on Send (the 48-hour deadline then runs from the send time), and closes the step when the window ends (`closed`, `close_reason: call_window`, `how_proceeded: no_contact`). Answers saved on a call come back as a `phone` round whose answers have `source: call`, `by` the claimant and `on_behalf_of` the adjudicator.

The delivery of questions to the claimant and the return of answers go through the **reflection API shared with ClaimInsights** (`Q13`, `Q25`, `Q31`). Claimant replies reach `received` on the server; the frontend learns about them by polling.

### 4.6 Decision and determination

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `GET {claim}/decision` | — | 200 `DecisionDraft` with `ETag` | — |
| `PUT {claim}/decision/issues/{area}` | Spec: `{ decision, determinationText }`. **PRD / RG G8: the draft also holds acceptSubtype, acceptDecision, subtype, decision, yourReasoning, determinationText** + `If-Match` | 200 `DecisionDraft`; 409 locked; 412 stale | Autosave, 800 ms (§8 G7) |
| `POST {claim}/decision/issues/{area}/reasoning` | `{ text }` | 201 `DecisionDraft`; 409 if reasoning already accepted | Add to Reasoning |
| `POST {claim}/decision/issues/{area}/reasoning/accept` | — | 200 `DecisionDraft` | Accept Reasoning (final) |
| `POST {claim}/decision/issues/{area}/submit` | — | 200 `DecisionDraft` (issue locked, `submittedAt`) | **PRD §8.5 / RG G8 proposal**; not in Spec §5 |
| `POST {claim}/determination` | Spec: `{ issues: [{ area, decision, determinationText }] }`. **PRD: `{ note? }`** (issues already submitted) + `Idempotency-Key` | 201 `{ determinationId, issuedAt, claimStatus: "completed" }`; 409 locked / already issued; 422 incomplete | Complete (§8 G8) |

**Shape in use since M10a — PLACEHOLDER (G7, `Q7`, `Q21`).** Defined in `webapp/src/types/api/claims.ts` (`DecisionDraftSchema`, `SaveIssueDraftRequestSchema`, `AddReasoningRequestSchema`); the first five calls above are used.

**Complete in use since M10b — PLACEHOLDER (G8, `Q21`).** `CompleteDecisionRequestSchema` (strict `{ note? }`: trimmed, 1–2,000 characters, left out when empty) and `CompleteDecisionSchema` (`{ determination_id, issued_at, claim_status: "completed" }`). The `Idempotency-Key` header is required; the same key must replay the first answer. **Assumed (to confirm with the backend):** the server adds the note to the claim's notes tagged `decision` as part of the determination (one request, so a note is never saved for a Complete that failed), sets `read_only: true` on the claim and the queue status `completed`, and answers 409 to any later write on the claim (drafts, notes, flag resolves).

- `GET {claim}/decision` → `{ version, updated_at, issues: [IssueDraft] }`. The version is sent back as `If-Match`.
- Each `IssueDraft`: `area`, `accept_subtype`, `accept_decision`, `subtype` (`{ code, label }` or null: the override), `decision` (`allow` / `deny` / `clear` or null: the override), `your_reasoning`, `determination_text`, `ai_determination_text` (for Reset), `subtype_options [{ code, label }]`, `reasoning_accepted`, `reasoning_additions [{ id, text, author, at }]`, `submitted_at`, `outcome` (`allowed` / `denied` / `cleared` or null) and `override`.
- `PUT …/issues/{area}` body (strict): `{ accept_subtype, accept_decision, subtype_code, decision, your_reasoning, determination_text }`. `subtype_code` and `decision` are null while their box is ticked. Limits: your reasoning 2,000 characters (Design); determination text 4,000 (**Proposed**).
- `POST …/reasoning` body: `{ text }`, trimmed, 1–2,000 characters (**Proposed**). `…/reasoning/accept` and `…/submit` have no body; Submit sends `If-Match`.
- Submit answers 422 when a choice or your reasoning is missing, and 409 while the decision is locked or the issue is already submitted. The server works out `outcome` and `override`. "No issue" accepted saves as Cleared.
- The AI values the cards show (sub type, recommendation, reasoning) come from the claim's issues (`subtype`, `recommendation`, `conclusion.reason`); the claim's per-issue `decision` shows the submitted outcome.
- Mock scenarios: `decision-error`, `decision-stale` (the first save answers 412), `decision-locked` (every write answers 409) and `decision-save-fails` (every write answers 500).

### 4.7 Claimant history

| Method & path | Request | Response | Notes |
|---|---|---|---|
| `GET /claimants/{claimantId}/history` | Spec: none. **PRD: `?benefitYears=&weeks=&issues=&match=&subIssues=&decisions=&discrepancies=&finalDecision=&adjudicators=&sort=`** | Spec: 200 `{ highlights: [{ type, title, note, weekEnding }], claims: [{ weekEnding, outcome, issueTypes, note }], issueTypes }` | The Design v1.3 rows need more fields: per-issue sub-issue and decision, adjudicator, final decision, discrepancies, appeal, ratings (§8 G9, `Q14`, `Q24`) |

**Shape in use since M8b — PLACEHOLDER (G9, `Q14`, `Q24`).** Defined in `webapp/src/types/api/claims.ts` (`ClaimantHistorySchema`); built from the prototype sample:

- **Query:** the PRD's parameter names, with lists comma-separated and empty filters left out; `match` only with two or more issue types; `sort` is one of `newest`, `oldest`, `conversation_low`, `conversation_high`, `documents_low`, `documents_high`.
- **`weeks [{ … }]`**, newest first unless sorted, each with:
  - `claim_id`, `week_ending` (YYYY-MM-DD), `benefit_year`, `eligible`
  - `issues [{ type, sub_issue, decision: allow | deny | not_applicable }]`
  - `adjudicator { id, name }`, `final_decision: same | subtype | decision`
  - `discrepancies [contradictory_statement | date_discrepancy | employer_vs_claimant | missing_document]`, `appeal`
  - `conversation_quality`, `document_quality` (1–5 or null)
- **`options { … }`**, so the filter lists come from the server:
  - `benefit_years [{ key, starts, ends, current }]`
  - `weeks [{ week_ending, benefit_year }]`
  - `issue_types [{ type, label, short_label, sub_issues }]`
  - `adjudicators [{ id, name, is_current }]`
- **Opening a week:** each week's `claim_id` opens with `GET /claims/{claim_id}` (`read_only: true`) for the previous-week view.

## 5. Differences between Spec §5 and PRD §8.5

| Topic | Spec v0.1 | PRD v0.1 | Follow |
|---|---|---|---|
| Auth endpoints | None (OIDC) | `/auth/login`, `/refresh`, `/logout` (JWT) | PRD |
| Analysis | Not listed | `GET {claim}/issues/{area}/analysis` + policy lookup | PRD (`Q11`) |
| Contact attempt body | `{ outcome, note? }` | `{ outcome, messageLeft: true, note? ≤ 300 }` | PRD |
| Close request | Manual `POST …/close` | Automatic server close | PRD / Design; the endpoint stays for the backend's use |
| Responses viewed | — | `POST …/responses-viewed` | PRD (`Q13`) |
| Submit per issue | — | `POST …/decision/issues/{area}/submit` | PRD |
| Decision values | `allow` / `deny` / null | Allow / Deny / **Clear**, plus sub type override | PRD (`Q7`, `Q21`) |
| Determination body | `{ issues[] }` | `{ note? }` | PRD (§8 G8) |
| Queue page size | 10 | 5 | PRD |
| History filters | None | Server-side filter parameters | PRD |
| Reflection statuses | Include `no_questions`, `deadline_expired` | Lock table without them | Keep the types; behaviour per [03 §9.4](03-ui-workflow.md#94-states) |

## 6. InsightPackage mapping

*(Spec §5.7 — Proposed; the BFF derives the screen content from the LLD v2.0 InsightPackage.)*

| UI element | InsightPackage source |
|---|---|
| Issue list | `periods[].recommendations[]`, one issue per area |
| Recommendation | `ineligibility_recommended`: true → Deny, false → Allow. `basis: INSUFFICIENT_BASIS` → "No recommendation — insufficient basis" |
| Claimant answer | `claimant_input_answer` |
| Sub-type badge | `subtype_refinement.label`; null → hidden |
| AI confidence and band | `confidence`, `confidence_band` |
| Facts table | `facts[]` (`label`, `value`, `status`, `requirement`, `confidence`, `source_turn_id`) |
| Issue conversation | Transcript turns matched by `facts[].source_turn_id` |
| Reasoning | `reasoning_ineligible` or `reasoning_eligible` (only one is ever present) |
| Determination text default | `suggested_eligibility_text.rendered`, falling back to the reasoning |
| Citations | `citations[]` (`Q12`) |
| Attention Required | `discrepancy_flags[]`, plus mandatory or conditional facts with `NOT_PROVIDED`, plus `outstanding_by_party` |
| Claim at a Glance › Facts | `evidence_summary.mandatory_total` and `mandatory_satisfied` |
| Documents | `supporting_document_ids`, `documents[]` |
| Conversation / transcript | The transcript signed link, fetched by the BFF (it expires after 300 s, so it never reaches the browser) |
| Queue priority and routing | `routing.action`, `routing.overall_band`, `routing.recommended_action` |
| Change detection | `ETag` derived from `certificate_hash` |

**No package source** (from agency data or agreed rules):
- readiness %
- the Relevant Timeline
- the evidence required / received table
- claimant history
- priority and due date
- claim amount and employer
- reflection-question suggestions
- conversation and document quality (`Q24`)

## 7. Backend design differences (Reading Guide)

The Reading Guide marks these parts **"Differs from our design"**: the screens and the backend service design don't match yet. A decision is needed before they can be built as drawn.

| Screen part | Backend design today | Question |
|---|---|---|
| Adjudication lock (notice centre, locked decisions) | No lock in the backend design | `Q20` |
| Decision status and options (Pending / Allowed / Denied / Cleared; per issue) | One decision per claim: Allow, Deny, Return for information, Refer; no Clear | `Q21` |
| Reflection status line and countdown (48 h, 2 business days) | A follow-up expires after 7 days | `Q22` |
| Add question | A fact code is needed with every question; text alone is not sent | `Q23` |
| Conversation quality, document quality, history quality sort and ratings | No source | `Q24` |
| Send to Claimant (how the answers come back) | Disposition and follow-up question flow; RG "decision 1" open | `Q25` |
| History decision filter (Allow / Deny / Not Applicable) | Per-issue disposition proposed (RG G9) | `Q14`, `Q21` |
| Complete | Writes the disposition from the submitted drafts (RG G8) | §8 G8 |

The Reading Guide also proposes designs **G1–G11** for parts no one had designed. They are Proposed, for agreement, and fill the data behind these screens:

| ID | Proposed design |
|---|---|
| G1 | Documents: what was provided and what is still needed |
| G2 | Relevant Timeline |
| G3 | Reported circumstance |
| G4 | Resolving attention items |
| G5 | Confidence per fact |
| G6 | Findings, trace and conclusion headline |
| G7 | Reflection: calls, skip, contact attempts and uploads |
| G8 | Decision drafts and submit |
| G9 | Claimant history decisions |
| G10 | Dashboard filed-date default and package rounds |
| G11 | Adjudication Readiness |

## 8. Gaps for the backend developer

| # | Gap | Needed by | Related |
|---|---|---|---|
| G1 | Wire casing: camelCase (Spec §5.2) or snake_case (PRD §8.5)? Confirm per endpoint | All mappers | — |
| G2 | Auth endpoints: request and response shapes, token lifetimes, refresh cookie path, error codes (401 / 423 / 429), role claim | `DI-FR-LG-*` | `Q3` |
| G3 | `GET /queue`: confirm the parameter names, the sort keys, the counts per tab and the default filed range (RG G10 filters on the certification date until the agency feed exists) | Dashboard | `Q1` |
| G4 | `ClaimFile`: per-issue readiness inputs for the breakdown popover (facts, documents, questions per issue), the reflection status chip, and the quality ratings | Overview | `Q4`, `Q24` |
| G5 | Conversation fact lines: which facts belong to which turn, the highlighted spans, the sources per fact | `DI-FR-OV-11`, `DI-FR-EL-09` | — |
| G6 | Analysis endpoint and policy clause lookup: fact IDs (A1…), status notes, evidence chips with source text, findings with related facts, trace steps, clause text with relied-on spans, date-outside-period flags | `DI-FR-AN-*` | `Q11`, `Q12` |
| G7 | Decision draft shape: accept flags, override sub type and decision, your reasoning, determination text, version; the sub-type code list per issue. **Added at M10a (PLACEHOLDER, §4.6):** `ai_determination_text` (for Reset), `subtype_options`, `reasoning_accepted`, `reasoning_additions` (author name and time), `submitted_at`, `outcome`, `override`; the text limits (determination 4,000, added reasoning 2,000); 422 on an incomplete Submit | `DI-FR-DC-*` | `Q7`, `Q21` |
| G8 | Determination body (`{ note }` vs `issues[]`) and response; how Complete relates to the per-issue submits. **M10b uses `{ note? }` (PLACEHOLDER, §4.6):** the server saves the note tagged Decision, marks the claim read-only and refuses later writes with 409 | `DI-FR-CP-*` | `Q21` |
| G9 | Claimant history: filter parameters and the full row shape (per-issue sub-issue and decision, adjudicator, final decision, discrepancies, appeal, ratings, BYE), sort keys | `DI-FR-HI-*` | `Q14`, `Q24` |
| G10 | Reflection: the `messageLeft` field, the call-back deadline rule (2 business days; holidays), the `responses-viewed` endpoint, follow-up rounds, claimant uploads per answer; `call_back_by` and `max_call_attempts` in `ReflectionState` (added at M9b, PLACEHOLDER) | `DI-FR-RQ-*` | `Q5`, `Q9`, `Q10`, `Q13`, `Q22` |
| G11 | The lock: will the server compute `decisionLocked` and `lockReason` exactly as the PRD §6.7 table? | `DI-FR-SH-07` | `Q20` |
| G12 | The previous-week read-only view: same `GET {claim}` with `readOnly`, or a separate endpoint? | `DI-FR-HI-14` | `Q15` |
| G13 | The shared reflection contract with ClaimInsights: one owner, one schema | `DI-FR-RQ-22` | `Q31` |

## 9. Mock responses

*(Strategy: [04 §8](04-technical-architecture.md#8-mock-strategy).)*

- Every mock follows §4 and the types in [07](07-data-models.md).
- **Since M3:** the browser uses service-level mocks with the same interface as the real modules, and MSW is used only in tests of the real modules ([04 §8.2](04-technical-architecture.md#82-location-and-design)). The first mocked resource is `auth`; `queue` follows at M4, with the 8 prototype claimants dated relative to today and the scenarios `queue-empty`, `queue-error`, `pin-fails` and `session-expired`. `claims` follows at M5a: every Dashboard claim opens Paul Nader's sample (project owner decision, 1 Dec 2026), an unknown claim answers 404, a second resolve answers 409; scenarios `claim-error`, `flag-resolve-fails`, `reflection-sent`, `reflection-received`.
- Fixtures for documented shapes start with `// PROVISIONAL — shape not confirmed by backend (Spec §5 / PRD §8.5)`. Those with no documented shape (§8 G4–G9) are marked `PLACEHOLDER`.
- The mock server reproduces the server-side rules: the reflection status machine, deadlines, attempt limit, auto-close, lock, draft versions (`ETag` / 412), submit validation (422) and idempotent Complete (409 on repeat).
- **Fixture data:**
  - the fictional Paul Nader claim (week ending relative to today), with consistent values
  - 8 queue rows matching the prototype's names and statuses
  - a history of past weeks across benefit years
  - flags with all three severities
- **Scenarios:** [09 §4](09-testing-strategy.md#4-scenarios).

## 10. Security and compliance requirements for API integration

*(FedRAMP controls from the NIST SP 800-53 catalog; mapping in [11 §4](11-compliance-requirements-mapping.md#4-fedramp--baseline-controls-proposed-mapping).)*

| Requirement | Control | Owner |
|---|---|---|
| Bearer tokens only; no API cookies except the auth refresh cookie | SC-23, IA-2 | FE / BE |
| Server-side role and assigned-claim checks on every call | AC-3, AC-6 | BE |
| Only `ssnLast4`; full SSN never sent; minimum data per screen | AC-6 | BE |
| `X-Request-Id` on every request; audit of every state-changing call with user, time, request ID, old and new values | AU-2, AU-3, AU-12 | FE / BE |
| Request bodies validated server-side (`extra_forbidden`); schema-built in the client | SI-10 | BE / FE |
| Safe error messages with `traceId`; no internal details | SI-11 | BE / FE |
| TLS 1.2+ (1.3 preferred) with FIPS-validated cryptography | SC-8, SC-13 | HOST / BE |
| The BFF does not log full query strings or request bodies (claimant name, PII) | AU-3, privacy | BE |
| Documents served as inline content to authorised users only; scanned on upload | AC-3, SI-3 | BE / HOST |
| `no-store` on API responses; exact-origin CORS | SC-28, SC-7 | BE |
