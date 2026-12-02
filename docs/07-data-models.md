# 07 — Data Models

| | |
|---|---|
| **Product** | DecisionInsights — adjudicator workspace for flagged weekly claims |
| **Document** | API data shapes, frontend (UI) models, enumerations, mappings, validation rules, data classification, browser storage and display formats |
| **Version** | 0.5 — Draft |
| **Change log** | 0.1 (30 Nov 2026): initial draft · 0.2 (2 Dec 2026): M9a: ReflectionState as built (§1.1) · 0.3 (2 Dec 2026): M9b: ReflectionState callBackBy and maxCallAttempts, call request bodies (§1.1) · 0.4 (2 Dec 2026): §1.1 DecisionDraft as built (M10a); the M9a / M9b notes moved below the table · 0.5 (2 Dec 2026): M10b: CompleteResult, readOnly in use, LocalNotice.ms |
| **Date** | 30 November 2026 |
| **Status** | Draft for review — **backend developer review required** |
| **Based on** | Frontend Technical Specification v0.1 §5.2; PRD v0.1 §11 and §6; Reading Guide (G1–G11 proposed data); prototype scripts |
| **Related documents** | [06 API Contracts](06-api-contracts.md) · [04 Technical Architecture](04-technical-architecture.md) |

> **In plain words**
>
> This document describes the **information** the app works with — a claim, an issue, a fact, a flag, a question, a decision — and the exact fields each one has.
>
> There are two layers:
> - what the **backend sends** (API data)
> - what the **screens use** (UI models)
>
> A small "mapper" translates between them, so a change in the backend touches one file. It also lists the input rules (for example "notes up to 500 characters") and what may and may not be kept in the browser.
>
> **What to review:** the backend developer confirms the Proposed shapes; NHES confirms the rules marked TBD.

**Status labels:** Confirmed · Proposed · Assumption · TBD · Verify · Prototype only ([01 §1.1](01-project-overview.md#11-status-labels-used-in-every-document)).

TypeScript notation is used for readability. `?` = optional, `| null` = may be null.

---

## 1. API data (Spec §5.2)

*(Proposed — no backend-confirmed contract exists yet ([06](06-api-contracts.md)). Wire casing per [06 §8 G1](06-api-contracts.md#8-gaps-for-the-backend-developer).)*

```ts
type Priority = "high" | "medium" | "low";
type ClaimStatus = "new" | "in_progress" | "completed";
type ConfidenceBand = "HIGH" | "REVIEW" | "ESCALATE";                 // LLD §8A.8
type Recommendation = "allow" | "deny" | "no_issue" | "insufficient_basis";
type FactStatus = "ESTABLISHED" | "NOT_PROVIDED" | "DECLINED" | "INFERRED";
type NoteTag = "general" | "decision" | string;                       // string = issue area, e.g. "ABLE"

interface Adjudicator { id: string; name: string; initials: string; email: string; roles: string[]; timeZone: string }

interface QueueSummary {
  assigned: number; dueToday: number; dueTodayHighPriority: number;
  inProgress: number; inProgressAvgAgeDays: number;
  completedToday: number; lastCompletedAt: string | null;
}

interface QueueItem {
  claimId: string;
  claimant: { id: string; name: string; ssnLast4: string };           // full SSN never sent
  priority: Priority; status: ClaimStatus;
  dueAt: string; filedAt: string; filedOnTime: boolean;
  issueLabel: string; benefitWeekEnding: string;
  claimAmount: { amount: number; currency: "USD" };
  employerName: string;
  confidence: number | null; confidenceBand: ConfidenceBand | null;
  documentCount: number; latestNote: string | null;
  pinned: boolean;
}

interface QueuePage {
  items: QueueItem[]; page: number; pageSize: number; total: number;
  counts: { all: number; new: number; in_progress: number; completed: number; pinned: number };
}

interface Issue {
  area: string;                       // "ABLE" | "AVAILABLE" | "REFUSAL" | ...
  label: string;                      // "Able To Work"
  subtype: { code: number; label: string } | null;
  claimantAnswer: boolean | null; aiFinding: boolean | null;
  recommendation: Recommendation;
  confidence: number | null; confidenceBand: ConfidenceBand | null;
  readinessPercent: number; evidenceGaps: number;
  facts: Fact[];
  reasoning: string;                  // AI reasoning shown in Decision
  suggestedDetermination: string | null;
  citations: { cite: string; type: string; text: string }[];
  conversationTurnIds: string[]; documentIds: string[];
  conclusion: { headline: string; text: string; reason: string; keyFindings: { title: string; detail: string }[] };
}

interface Fact {
  code: string; label: string; value: string | null; status: FactStatus;
  requirement: "MANDATORY" | "CONDITIONAL"; confidence: number;
  evidence: string; sourceTurnId: string | null;
}

interface ClaimFile {
  claimId: string; packageId: string; status: ClaimStatus; readOnly: boolean;
  claimant: { id: string; name: string };
  weekEnding: string; filedAt: string;
  glance: {
    reportedCircumstance: string; conversationStatus: "completed" | "in_progress";
    criticalFacts: number; unresolvedFacts: number;
    documentsRequired: number; documentsReceived: number;
  };
  readiness: { overallPercent: number; label: "ready" | "review_required" };
  issues: Issue[];
  conclusion: { headline: string; paragraphs: string[] };
  timeline: { id: string; from: string; to: string | null; text: string; collectedAt: string; source: string }[];
  evidence: { description: string; required: number | boolean; received: number | boolean; complete: boolean }[];
  provenance: Record<string, string>; // InsightPackage version strings, kept for audit
}

interface Turn { id: string; sender: "assistant" | "claimant"; text: string; at: string; issueAreas: string[] }

interface ClaimDocument {
  id: string; fileName: string; mimeType: string; sizeBytes: number | null;
  receivedAt: string; kind: "upload" | "transcript" | "employer" | "agency"; issueAreas: string[];
}

interface Flag {
  id: string; severity: "high" | "medium" | "low"; title: string; text: string;
  state: "open" | "resolved" | "no_resolution_needed";
  resolution: { note: string | null; by: { name: string; initials: string }; at: string } | null;
}

interface Note { id: string; tag: NoteTag; text: string; author: { name: string; initials: string }; createdAt: string }

type RqStatus = "need_review" | "no_questions" | "sent" | "deadline_expired"
              | "received" | "handled" | "proceeded" | "closed";

interface RqQuestion {
  id: string; text: string; origin: "ai" | "adjudicator"; followUp: boolean;
  state: "suggested" | "sent" | "answered";
  answer: { text: string; at: string; by: string; onBehalfOf: string | null } | null;
}

interface ReflectionState {
  status: RqStatus; decisionLocked: boolean; lockReason: string | null;
  maxRounds: number; currentRound: number;
  deadlineAt: string | null; callWindowEndsAt: string | null; sentAt: string | null;
  suggested: RqQuestion[];
  rounds: { round: number; channel: "portal" | "email" | "phone"; sentAt: string | null; questions: RqQuestion[] }[];
  contactAttempts: { type: "call" | "email"; outcome: "answered" | "no_answer" | "sent"; note: string | null; at: string }[];
  lastAudit: { action: string; at: string } | null;
}

interface DecisionDraft {
  version: string;
  issues: {
    area: string; decision: "allow" | "deny" | null; determinationText: string;
    reasoningAccepted: boolean;
    reasoningAdditions: { id: string; text: string; author: string; at: string }[];
  }[];
  updatedAt: string;
}
```

### 1.1 Additions the screens need (PRD §11, RG — Proposed)

The PRD §11 entity list and the Reading Guide go beyond the Spec types. Each addition below is a **gap until the backend confirms it** ([06 §8](06-api-contracts.md#8-gaps-for-the-backend-developer)).

| Entity | Extra fields | Source | Gap |
|---|---|---|---|
| `ReflectionState` | `responsesViewed`, `howProceeded`, close reason (`deadline` / `call_window`), `contactAttempts[].messageLeft` | PRD §11, §6.7 | G10 |
| `DecisionDraft.issues[]` | `acceptSubtype`, `acceptDecision`, `subtype` (override), `decision` incl. **`clear`**, `yourReasoning`, `submittedAt`, `override` | PRD §11, RG G8 | G7 |
| `ClaimFile.readiness` | Per-issue inputs: facts established / needed, documents received / expected, questions answered / asked | PRD §6.4, RG G11 | G4 |
| `ClaimFile.glance` | Conversation quality and document quality (1–5) | Design §4b | G4, `Q24` |
| Analysis | Facts (ID, status Established / Partial / Disputed / Missing, note, evidence chips, policy, confidence), findings (related facts, policy, confidence), trace steps (fact, verbatim turn, document extract, policy clause with spans), out-of-period flags | PRD §11, Design §4d | G6, `Q11` |
| `HistoryWeek` | `weekEnding`, `benefitYearEnding`, `issues[]` (type, sub-issue, decision Allow / Deny / Not Applicable), `adjudicator`, `finalDecision` (same / subtype / decision), `discrepancies[]`, `appeal`, ratings | PRD §11, Design §4h | G9, `Q14` |
| Conversation fact lines | Per claimant turn: facts with issue, label, value, sources and highlight spans | Design §5a | G5 |

*As built at M9a:* `ReflectionState` in `webapp/src/types/models.ts` has every field above plus `howProceeded`, `responsesViewed` and `closeReason`; contact attempts carry `messageLeft`. Each question is `{ id, text, origin, followUp, state, answer }`, where `answer` is `{ text, at, by, onBehalfOf, source, documents }` or `null`. The `ReflectionView` helpers live in `features/claim-file/reflection/reflectionRules.ts`.

*As built at M9b:* `ReflectionState` adds `callBackBy: string | null` and `maxCallAttempts: number` (PLACEHOLDER, G10). `reflectionRules.ts` adds the `ReflectionView` helpers `missedCalls`, `currentAttempt`, `attemptLimitReached` and `callWindowOpen`. Request bodies (strict): contact attempt `{ outcome: 'no_answer', message_left: true, note? }` (note at most 300 characters) and call answers `{ answers: [{ question_id, answer }] }` (at least one; each answer 1–2,000 characters, Proposed). The typed answers and notes stay in the component's memory until saved; nothing goes to browser storage or the URL.

*As built at M10a (PLACEHOLDER, G7):* in `webapp/src/types/models.ts`, `DecisionDraft` is `{ version, issues: IssueDraft[], updatedAt }`. `IssueDraft` extends the editable part, `IssueDraftEdit` (`acceptSubtype`, `acceptDecision`, `subtype: { code, label } | null`, `decision: 'allow' | 'deny' | 'clear' | null`, `yourReasoning`, `determinationText`), with `area`, `aiDeterminationText`, `subtypeOptions`, `reasoningAccepted`, `reasoningAdditions [{ id, text, author, at }]`, `submittedAt`, `outcome: 'allowed' | 'denied' | 'cleared' | null` and `override`. The planned `IssueDecisionEdit` view is `IssueDraftEdit` (kept in the issue row until saved) plus `issueChoice()` in `features/claim-file/decision/decisionRules.ts`, which gives what Submit saves, whether it is an override, and `missing[]`. Limits: your reasoning 2,000 (Design); determination text 4,000 and each added reasoning 2,000 (Proposed). Nothing goes to browser storage or the URL.
*As built at M10b (PLACEHOLDER, G8):* `CompleteResult` is `{ determinationId, issuedAt, claimStatus: 'completed' }`. `ClaimFile.readOnly` (already in the claim) now drives the read-only claim. The notice centre's `LocalNotice` gains an optional `ms` (how long a green message stays: 6 s after Submit, 12 s after Complete). The Adjudicator note limit is `DECISION_NOTE_MAX` = 2,000.

## 2. Enumerations

| Enumeration | Values | Display |
|---|---|---|
| `Priority` | high · medium · low | "High" / "Medium" / "Low" with a coloured dot |
| `ClaimStatus` | new · in_progress · completed | "New" / "In Progress" / "Completed" pill |
| `ConfidenceBand` | HIGH · REVIEW · ESCALATE | Analysis band label; colour green ≥ 80, amber 60–79, red < 60 (PRD §6.5) |
| `Recommendation` | allow · deny · no_issue · insufficient_basis | "Allow" / "Deny" / "No issue found" / "No recommendation — insufficient basis" |
| `FactStatus` (Facts tab) | ESTABLISHED · NOT_PROVIDED · DECLINED · INFERRED | Shown as the raw remark, e.g. `ESTABLISHED` |
| Analysis fact status | Established · Partial · Disputed · Missing | Text label + colour (Proposed mapping from the package, RG G5 / G6) |
| `RqStatus` | need_review · no_questions · sent · deadline_expired · received · handled · proceeded · closed | Lock table ([02 §4.7](02-prd.md#47-reflection-questions-step)) |
| Issue decision status | pending · allowed · denied · cleared | "Pending" / "Allowed" / "Denied" / "Cleared" |
| Flag severity / state | high · medium · low / open · resolved · no_resolution_needed | "High" / "Medium" / "Low"; "Resolved" / "No action needed" |
| History decision | Allow · Deny · Not Applicable | Chip colours: allowed / denied / plain |
| Final decision | same · subtype · decision | "Same as AI Recommendation" / "Subtype Changed" / "Decision Changed" |
| Discrepancy | Contradictory statement · Date discrepancy · Employer vs claimant · Missing document · No discrepancy | Chip with icon |
| How we proceeded | Sent to claimant · Called claimant · Skipped questions · No reply by the deadline · No contact on call | Rail footer |
| Sub types (sample, `Q7`) | Able: Illness or Injury, Medical restriction, Pregnancy · Available: Childcare, Transportation, Out of area / travel · Refusal: Corona Virus Related, Wage / pay, Schedule conflict | Prototype `SUB_ISSUES` — **Prototype only**, final list TBD |

## 3. UI models

UI models are camelCase types derived from the zod schemas in `types/`. Where the DTO differs, a mapper produces the UI model ([§4](#4-mapping-api-data-to-ui-models)).

| UI model | Built from | Notes |
|---|---|---|
| `CurrentUser` | `Adjudicator` | name, initials, role label, timeZone |
| `QueueRow` | `QueueItem` | `maskedSsn` = `XXX-XX-${ssnLast4}`; `dueLabel` ("Today" / "Tomorrow" / "Aug 28"); `confidenceText` ("92%" / "--") |
| `ClaimFileModel` | `ClaimFile` + `ReflectionState` + `DecisionDraft` | Header, glance, readiness, issues, rail data, lock |
| `IssueView` | `Issue` | `showSubtype`, `showRecommendation` from the sub-issue rule (PRD §6.5); `shortName` (Able / Available / Work Refusal) |
| `LockState` | `ReflectionState`, `ClaimFile.readOnly` | `{ locked, reason, readOnly }` — derived, never stored |
| `ReflectionView` | `ReflectionState` | `countdownTo` (deadline / call window), `attemptsUsed`, `attemptLimitReached`, `canViewResponses`, `isNewResponse` |
| `IssueDecisionEdit` | `DecisionDraft.issues[]` + local buffer | Ticks, overrides, reasoning, determination text, `missing[]` (what Submit still needs), `summary` |
| `AppError` | Any error | `{ status, code, message, fields?, requestId }`; the message is always safe |

## 4. Mapping API data to UI models

| Rule | Example |
|---|---|
| snake_case → camelCase, one mapper per resource | `ready_for_review` → `readyForReview` |
| Null confidence → "--" (never "0%") | `confidence: null` → `"--"` |
| Whole percent | `0.9775` or `97.75` → "98%" (confirm the scale, G1) |
| Recommendation label | `deny` → "Deny"; `no_issue` → hidden pill text, sub type "No issue" |
| Sub-issue rule | claimant Yes, AI No → show sub type + Allow / Deny; equal → "No issue", no recommendation |
| Dates | ISO UTC → agency time zone, MM/DD/YYYY, 12-hour time |
| Masked SSN | `ssnLast4: "4821"` → "XXX-XX-4821" |
| Decision status | submitted `allow` → "Allowed"; `deny` → "Denied"; `clear` / no issue → "Cleared" |
| Notice text | Built from the i18n templates and server values; never from server HTML |

## 5. Validation rules

| Field | Rule | Source |
|---|---|---|
| Sign-in email / password | Required; email format | `DI-FR-LG-01` |
| Resolution Note | Optional; ≤ 200 characters | `DI-FR-OV-08` |
| Issue note / rail note | Required to save; ≤ 500 characters | `DI-FR-EL-12`, `DI-FR-RL-08`, Spec §5.4 |
| Added question | Required; length TBD (`Q23`) | `DI-FR-RQ-06` |
| Additional message (missed call) | Optional; ≤ 300 characters | `DI-FR-RQ-11` |
| Message left | Must be ticked before Log attempt | `DI-FR-RQ-12` |
| Claimant response (call) | Required for every ticked question | `DI-FR-RQ-14` |
| Send to Claimant | At least one question ticked | `DI-FR-RQ-08` |
| Your reasoning | Required when either Accept box is unticked; ≤ 2000 characters | `DI-FR-DC-12` |
| Additional reasoning | Required to save; length TBD | `DI-FR-DC-11` |
| Override | New sub type and / or new decision required when the box is unticked | `DI-FR-DC-15` |
| Determination text | Non-empty (Spec §4.3.4); length TBD | `DI-FR-DC-13` |
| Adjudicator Notes | Optional; ≤ 2000 characters | `DI-FR-CP-01` |
| Dashboard search | Trimmed; claimant name never put in the URL | `DI-FR-DB-03` |

The server remains authoritative for every rule.

## 6. Data classification

*(PRD §11 — Confirmed.)*

| Entity | Classification |
|---|---|
| Adjudicator | Staff PII |
| QueueItem, ClaimFile, Issue, Analysis, Flag, Note, ReflectionState, HistoryWeek | Confidential UC information |
| Turn / Document | Confidential UC information; may contain medical or financial data |
| DecisionDraft / determination | Confidential UC information; **legal record** |

## 7. Browser storage

| Store | Content | Allowed |
|---|---|---|
| Memory (JS) | Access token, query cache, per-claim edit buffers | Yes; cleared on sign-out |
| `localStorage` | Sidebar collapsed preference only | Yes (non-sensitive) |
| `localStorage` / `sessionStorage` | Tokens, claim data, notes, drafts, claimant names | **No** (SC-28) |
| URL | Opaque claim ID; Dashboard tab, filters (except claimant name), sort, page | Yes; no PII |
| Cookies | HttpOnly refresh token (auth path only) | Set by the server |

The prototype's `ci_reflection_request` and `ci_reflection_draft_*` keys are **Prototype only**.

## 8. Display formats

| Value | Format |
|---|---|
| Dates | MM/DD/YYYY (e.g. 08/08/2026); long form for BYE ("December 31, 2026") |
| Times | 12-hour with AM/PM (e.g. 10:15 AM), agency time zone |
| Date + time | "10/27/2026, 03:15 PM" |
| Due | "Today" / "Tomorrow" / short date ("Aug 28"), computed in the agency time zone |
| Countdown | "response due in 47h 59m"; call window "ends 10/30/2026, 12:00 AM" |
| Confidence | Whole percent ("92%"), or "--" |
| Money | `$486.00` (USD) |
| File size | KB / MB (e.g. "1.8 MB"); "Transcript" for the transcript |
| Counters | "n / max" (e.g. "0 / 2000") |
| SSN | "XXX-XX-1234" |

## 9. Data protection, privacy and records retention

### 9.1 Requirements by data entity

| Entity | Frontend rule | Backend / owner |
|---|---|---|
| Claimant identity | Name shown only on assigned claims; only the SSN last four digits | Name restored only for the assigned adjudicator (RG identity store) |
| Conversation, documents | Shown in the claim file only; documents as revocable blobs; no download (`Q16`) | Storage, scanning, retention (`Q18`) |
| Decisions, reasoning, determination | Saved through the API; never cached in browser storage | Legal record; audit; retention (`Q18`) |
| Notes, contact attempts | Saved through the API | Retention (`Q18`) |

### 9.2 Frontend data handling rules

- **Minimum data:** request and render only what the screen needs.
- **Clearing:** clear every cache and buffer on sign-out and idle timeout.
- **No leakage:** no PII in logs, analytics, error reports or URLs.
- **Text only:** render all free text as text.

### 9.3 Product rules

The claimant never sees the AI recommendation, reasoning, confidence or routing. Only the adjudicator-approved determination text reaches them ([02 §7.3](02-prd.md#73-product-rules-kept-from-the-source-prd-not-compliance-standards)).

### 9.4 Records retention and incident reporting

Retention periods are `TBD` (`Q18`). Incident reporting is owned by NHES and DoIT. The frontend keeps no records of its own.
