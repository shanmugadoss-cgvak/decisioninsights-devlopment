/**
 * Claim file contract (docs/06 §4.3, docs/07 §1).
 *
 * - `ClaimFile`, `Flag` and the flag resolve body: PROVISIONAL — field names from docs/07 §1
 *   in the PRD's snake_case convention (gap G1); not confirmed by the backend.
 * - The quality ratings and the per-issue readiness inputs: PLACEHOLDER — no documented
 *   shape exists yet (gap G4, Q4, Q24).
 * - The reflection state: only the fields the Overview and the notice centre read (M5a);
 *   the full workflow arrives at M9.
 * The mappers in api/mappers/claims.ts absorb any change.
 */
import { z } from 'zod';

export const RQ_STATUSES = [
  'need_review',
  'no_questions',
  'sent',
  'deadline_expired',
  'received',
  'handled',
  'proceeded',
  'closed',
] as const;
export type RqStatusDto = (typeof RQ_STATUSES)[number];

export const ISSUE_DECISIONS = ['pending', 'allowed', 'denied', 'cleared'] as const;
export const RECOMMENDATIONS = ['allow', 'deny', 'no_issue', 'insufficient_basis'] as const;

/** Notes (docs/07 §1 Note) — PROVISIONAL. Issue and general notes are at most 500 characters. */
export const NOTE_MAX = 500;
export const NoteSchema = z.object({
  id: z.string(),
  tag: z.string(),
  text: z.string(),
  author: z.object({ name: z.string(), initials: z.string() }),
  created_at: z.string(),
});
export const NoteListSchema = z.array(NoteSchema);
export type NoteDto = z.infer<typeof NoteSchema>;
export const CreateNoteRequestSchema = z.strictObject({
  tag: z.string().min(1),
  text: z.string().trim().min(1).max(NOTE_MAX),
});

const Quality = z.object({ score: z.number().int().min(1).max(5), label: z.string() });
const Count = z.object({ got: z.number().int().nonnegative(), of: z.number().int().nonnegative() });

export const ClaimFileSchema = z.object({
  claim_id: z.string().min(1),
  status: z.enum(['new', 'in_progress', 'completed']),
  read_only: z.boolean(),
  claimant: z.object({ id: z.string(), name: z.string() }),
  week_ending: z.string(),
  filed_at: z.string(),
  glance: z.object({
    reported_circumstance: z.string(),
    // PLACEHOLDER (G4, Q24)
    conversation_quality: Quality.nullable(),
    document_quality: Quality.nullable(),
    critical_facts: z.number().int().nonnegative(),
    unresolved_facts: z.number().int().nonnegative(),
    documents_required: z.number().int().nonnegative(),
    documents_received: z.number().int().nonnegative(),
  }),
  readiness: z.object({
    overall_percent: z.number().min(0).max(100),
    // PLACEHOLDER (G4, Q4): the inputs behind the breakdown popover.
    issues: z.array(
      z.object({
        area: z.string(),
        label: z.string(),
        facts: Count,
        documents: Count,
        questions: Count,
        percent: z.number().min(0).max(100),
      }),
    ),
  }),
  // PROVISIONAL (docs/07 §1 Issue). The facts table and the per-issue conclusion are
  // PLACEHOLDER where docs/07 has no field yet (G6).
  issues: z.array(
    z.object({
      area: z.string(),
      label: z.string(),
      short_label: z.string(),
      decision: z.enum(ISSUE_DECISIONS),
      claimant_answer: z.boolean().nullable(),
      ai_finding: z.boolean().nullable(),
      subtype: z.object({ code: z.number().int(), label: z.string() }).nullable(),
      recommendation: z.enum(RECOMMENDATIONS),
      confidence: z.number().min(0).max(100).nullable(),
      facts: z.array(
        z.object({
          question: z.string(),
          answer: z.string().nullable(),
          status: z.string(),
          evidence: z.string().nullable(),
          confidence: z.number().min(0).max(100).nullable(),
        }),
      ),
      conclusion: z.object({
        headline: z.string(),
        text: z.string(),
        reason: z.string(),
        key_findings: z.array(z.object({ title: z.string(), detail: z.string() })),
      }),
      conversation_turn_ids: z.array(z.string()),
      document_ids: z.array(z.string()),
    }),
  ),
  // PROVISIONAL (docs/07 §1 ClaimFile.timeline, .evidence): the right rail's Relevant Timeline
  // (dated events with where they were collected) and Document List / Evidence Gap.
  timeline: z.array(
    z.object({
      id: z.string(),
      from: z.string(),
      to: z.string().nullable(),
      text: z.string(),
      collected_at: z.string(),
      source: z.string(),
    }),
  ),
  evidence: z.array(
    z.object({
      description: z.string(),
      required: z.number().int().nonnegative(),
      received: z.number().int().nonnegative(),
      complete: z.boolean(),
    }),
  ),
  // PROVISIONAL (docs/07 §1 ClaimFile.conclusion; G6): headline = "Overall Conclusion",
  // paragraphs = "Review Claim Summary".
  conclusion: z.object({ headline: z.string(), paragraphs: z.array(z.string()) }),
});
export type ClaimFileDto = z.infer<typeof ClaimFileSchema>;

/**
 * Conversation with fact lines — PLACEHOLDER (gap G5: which facts belong to which answer,
 * the highlighted spans and the sources are not yet defined by the backend). Highlights are
 * character ranges into `text` (start inclusive, end exclusive); the text is shown as text.
 */
export const TurnSchema = z.object({
  id: z.string(),
  sender: z.enum(['assistant', 'claimant']),
  text: z.string(),
  at: z.string(),
  highlights: z.array(
    z.object({
      start: z.number().int().nonnegative(),
      end: z.number().int().positive(),
      issue: z.string(),
    }),
  ),
  facts: z.array(
    z.object({
      issue: z.string(),
      label: z.string(),
      value: z.string(),
      gap: z.boolean(),
      sources: z.array(
        z.object({ kind: z.enum(['conversation', 'document', 'none']), name: z.string() }),
      ),
    }),
  ),
});
export const ConversationSchema = z.object({ messages: z.array(TurnSchema) });
export type TurnDto = z.infer<typeof TurnSchema>;
export type ConversationDto = z.infer<typeof ConversationSchema>;

/** Claim documents — PROVISIONAL (docs/07 §1 ClaimDocument). */
export const ClaimDocumentSchema = z.object({
  id: z.string(),
  file_name: z.string(),
  mime_type: z.string(),
  size_bytes: z.number().int().nonnegative().nullable(),
  received_at: z.string(),
  kind: z.enum(['upload', 'transcript', 'employer', 'agency']),
});
export const ClaimDocumentListSchema = z.array(ClaimDocumentSchema);
export type ClaimDocumentDto = z.infer<typeof ClaimDocumentSchema>;

/**
 * A reflection question (docs/07 §1 RqQuestion) — PROVISIONAL. The answer's source and
 * documents (names of files the claimant uploaded with it) are PLACEHOLDER (G10).
 */
export const RqQuestionSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  origin: z.enum(['ai', 'adjudicator']),
  follow_up: z.boolean(),
  state: z.enum(['suggested', 'sent', 'answered']),
  answer: z
    .object({
      text: z.string(),
      at: z.string(),
      by: z.string(),
      on_behalf_of: z.string().nullable(),
      source: z.enum(['claimant', 'call']),
      documents: z.array(z.string()),
    })
    .nullable(),
});
export type RqQuestionDto = z.infer<typeof RqQuestionSchema>;

/** How the adjudicator proceeded with the questions — PLACEHOLDER (G10, docs/07 §1.1). */
export const HOW_PROCEEDED = [
  'sent_to_claimant',
  'called_claimant',
  'skipped',
  'no_reply',
  'no_contact',
] as const;

/**
 * The reflection-question state (docs/07 §1 ReflectionState) — PROVISIONAL. The server owns
 * the status, the deadlines and the lock; the browser only shows them (docs/04 §7.3).
 * PLACEHOLDER (G10, Q13): `responses_viewed`, `close_reason`, `how_proceeded` and each contact
 * attempt's `message_left`.
 */
export const ReflectionStateSchema = z.object({
  status: z.enum(RQ_STATUSES),
  decision_locked: z.boolean(),
  last_audit: z.object({ action: z.string(), at: z.string() }).nullable(),
  max_rounds: z.number().int().positive(),
  current_round: z.number().int().nonnegative(),
  /** When the questions were sent, and when the claimant's answers are due (48 h, Q5). */
  sent_at: z.string().nullable(),
  deadline_at: z.string().nullable(),
  /** The call-back deadline after an unanswered call (Call Claimant, M9b). */
  call_window_ends_at: z.string().nullable(),
  /**
   * PLACEHOLDER (G10): the call-back deadline the next unanswered call would set — the open
   * window's end once there is one. The server works out the business days (Q5), so the browser
   * never does.
   */
  call_back_by: z.string().nullable(),
  /** PLACEHOLDER (G10): the call attempt limit, a single server setting (2, Q5). */
  max_call_attempts: z.number().int().positive(),
  suggested: z.array(RqQuestionSchema),
  rounds: z.array(
    z.object({
      round: z.number().int().positive(),
      channel: z.enum(['portal', 'email', 'phone']),
      sent_at: z.string().nullable(),
      questions: z.array(RqQuestionSchema),
    }),
  ),
  contact_attempts: z.array(
    z.object({
      type: z.enum(['call', 'email']),
      outcome: z.enum(['answered', 'no_answer', 'sent']),
      message_left: z.boolean(),
      note: z.string().nullable(),
      at: z.string(),
    }),
  ),
  how_proceeded: z.enum(HOW_PROCEEDED).nullable(),
  /** The adjudicator has opened the claimant's answers (clears NEW). */
  responses_viewed: z.boolean(),
  /** Why the server closed the request on its own. */
  close_reason: z.enum(['deadline', 'call_window']).nullable(),
});
export type ReflectionStateDto = z.infer<typeof ReflectionStateSchema>;

/**
 * An added question (DI-FR-RQ-06). Its length is not yet agreed (Q23); 500 characters is the
 * working limit, as for notes.
 */
export const RQ_QUESTION_MAX = 500;
export const AddQuestionRequestSchema = z.strictObject({
  text: z.string().trim().min(1).max(RQ_QUESTION_MAX),
});
export type AddQuestionRequestDto = z.infer<typeof AddQuestionRequestSchema>;

/** Send to Claimant (DI-FR-RQ-08): the ticked questions. */
export const SendQuestionsRequestSchema = z.strictObject({
  question_ids: z.array(z.string().min(1)).min(1),
});
export type SendQuestionsRequestDto = z.infer<typeof SendQuestionsRequestSchema>;

/** The longest additional message on an unanswered call (DI-FR-RQ-11). */
export const CALL_NOTE_MAX = 300;
/** Log attempt (DI-FR-RQ-12): an unanswered call with the standard message left. */
export const ContactAttemptRequestSchema = z.strictObject({
  outcome: z.literal('no_answer'),
  message_left: z.literal(true),
  note: z.string().trim().min(1).max(CALL_NOTE_MAX).optional(),
});
export type ContactAttemptRequestDto = z.infer<typeof ContactAttemptRequestSchema>;

/** The longest claimant response typed on a call (Proposed, docs/03 §9.6). */
export const CALL_ANSWER_MAX = 2000;
/** Save Responses (DI-FR-RQ-14): every ticked question with the claimant's answer. */
export const CallAnswersRequestSchema = z.strictObject({
  answers: z
    .array(
      z.strictObject({
        question_id: z.string().min(1),
        answer: z.string().trim().min(1).max(CALL_ANSWER_MAX),
      }),
    )
    .min(1),
});
export type CallAnswersRequestDto = z.infer<typeof CallAnswersRequestSchema>;

/**
 * Decision draft (docs/06 §4.6, docs/07 §1.1) — PLACEHOLDER (gap G7, Q7, Q21): one decision
 * per issue with Allow / Deny / Clear. The AI values (sub type, recommendation, reasoning)
 * come from the claim's issues; the draft holds the adjudicator's choices. `subtype` and
 * `decision` are the overrides (null while the AI value is accepted).
 */
export const OVERRIDE_DECISIONS = ['allow', 'deny', 'clear'] as const;
export const ISSUE_OUTCOMES = ['allowed', 'denied', 'cleared'] as const;
/** Your reasoning, at most 2,000 characters (DI-FR-DC-12). */
export const YOUR_REASONING_MAX = 2000;
/** Additional reasoning, at most 2,000 characters (Proposed). */
export const ADDED_REASONING_MAX = 2000;
/** Determination text, at most 4,000 characters (Proposed; Spec §4.3.4 only says non-empty). */
export const DETERMINATION_MAX = 4000;

const SubtypeOptionSchema = z.object({ code: z.number().int(), label: z.string() });

export const IssueDraftSchema = z.object({
  area: z.string(),
  accept_subtype: z.boolean(),
  accept_decision: z.boolean(),
  subtype: SubtypeOptionSchema.nullable(),
  decision: z.enum(OVERRIDE_DECISIONS).nullable(),
  your_reasoning: z.string(),
  determination_text: z.string(),
  ai_determination_text: z.string(),
  subtype_options: z.array(SubtypeOptionSchema),
  reasoning_accepted: z.boolean(),
  reasoning_additions: z.array(
    z.object({ id: z.string(), text: z.string(), author: z.string(), at: z.string() }),
  ),
  submitted_at: z.string().nullable(),
  outcome: z.enum(ISSUE_OUTCOMES).nullable(),
  override: z.boolean(),
});
export type IssueDraftDto = z.infer<typeof IssueDraftSchema>;

export const DecisionDraftSchema = z.object({
  version: z.string(),
  issues: z.array(IssueDraftSchema),
  updated_at: z.string(),
});
export type DecisionDraftDto = z.infer<typeof DecisionDraftSchema>;

/** The autosaved draft of one issue (PUT …/decision/issues/{area}, with If-Match). */
export const SaveIssueDraftRequestSchema = z.strictObject({
  accept_subtype: z.boolean(),
  accept_decision: z.boolean(),
  subtype_code: z.number().int().nullable(),
  decision: z.enum(OVERRIDE_DECISIONS).nullable(),
  your_reasoning: z.string().max(YOUR_REASONING_MAX),
  determination_text: z.string().max(DETERMINATION_MAX),
});
export type SaveIssueDraftRequestDto = z.infer<typeof SaveIssueDraftRequestSchema>;

/** Add to Reasoning (POST …/reasoning). */
export const AddReasoningRequestSchema = z.strictObject({
  text: z.string().trim().min(1).max(ADDED_REASONING_MAX),
});
export type AddReasoningRequestDto = z.infer<typeof AddReasoningRequestSchema>;

/** Adjudicator Notes, at most 2,000 characters (DI-FR-CP-01). */
export const DECISION_NOTE_MAX = 2000;

/**
 * Complete (POST …/determination, with Idempotency-Key) — PLACEHOLDER (G8, Q21): the issues
 * are already submitted, so the body only carries the optional note, which the server adds to
 * the claim's notes tagged Decision. An empty note is left out.
 */
export const CompleteDecisionRequestSchema = z.strictObject({
  note: z.string().trim().min(1).max(DECISION_NOTE_MAX).optional(),
});
export type CompleteDecisionRequestDto = z.infer<typeof CompleteDecisionRequestSchema>;

export const CompleteDecisionSchema = z.object({
  determination_id: z.string().min(1),
  issued_at: z.string(),
  claim_status: z.literal('completed'),
});
export type CompleteDecisionDto = z.infer<typeof CompleteDecisionSchema>;

export const FlagSchema = z.object({
  id: z.string().min(1),
  severity: z.enum(['high', 'medium', 'low']),
  title: z.string(),
  text: z.string(),
  state: z.enum(['open', 'resolved', 'no_resolution_needed']),
  resolution: z
    .object({
      note: z.string().nullable(),
      by: z.object({ name: z.string(), initials: z.string() }),
      at: z.string(),
    })
    .nullable(),
});
export type FlagDto = z.infer<typeof FlagSchema>;
export const FlagListSchema = z.array(FlagSchema);

/** A resolution note is at most 200 characters (DI-FR-OV-08). */
export const FLAG_NOTE_MAX = 200;

export const ResolveFlagRequestSchema = z.strictObject({
  outcome: z.enum(['resolved', 'no_resolution_needed']),
  note: z.string().trim().min(1).max(FLAG_NOTE_MAX).optional(),
});
export type ResolveFlagRequestDto = z.infer<typeof ResolveFlagRequestSchema>;

/**
 * One issue's analysis — PLACEHOLDER (gap G6, Q11: the analysis endpoint and the policy
 * clause lookup have no agreed shape). Built from the prototype's Analysis sample
 * (js/ai-analysis-brief.js). Self-contained: the quotes, document extracts and policy
 * clauses a fact or finding refers to come in the same response, so no policy-lookup path
 * is invented. Highlights are character ranges into `text` (start inclusive, end exclusive).
 */
export const FACT_STATUSES = ['established', 'partial', 'disputed', 'missing'] as const;
export const EVIDENCE_STANCES = ['supports', 'contradicts', 'partial'] as const;
export const SOURCE_TYPES = [
  'hospital',
  'doctor',
  'work_search',
  'employer',
  'schedule',
  'other',
] as const;
const Range = z.object({ start: z.number().int().nonnegative(), end: z.number().int().positive() });
const Percent = z.number().min(0).max(100);

export const IssueAnalysisSchema = z.object({
  area: z.string(),
  confidence: Percent.nullable(),
  facts: z.array(
    z.object({
      ref: z.string().min(1),
      question: z.string(),
      value: z.string(),
      status: z.enum(FACT_STATUSES),
      note: z.string().nullable(),
      confidence: Percent.nullable(),
      // The evidence chips, in order: the claimant's words (a message) or a document.
      sources: z.array(
        z.object({ kind: z.enum(['conversation', 'document']), ref: z.string().min(1) }),
      ),
      message_ids: z.array(z.string()),
      evidence_ids: z.array(z.string()),
      // How each document bears on the fact (also documents not listed in evidence_ids).
      stances: z.array(z.object({ evidence_id: z.string(), stance: z.enum(EVIDENCE_STANCES) })),
      policy_ids: z.array(z.string()),
    }),
  ),
  findings: z.array(
    z.object({
      id: z.string().min(1),
      number: z.string(),
      title: z.string(),
      fact_refs: z.array(z.string()).min(1),
      lead_fact_ref: z.string(),
      policy_id: z.string(),
      evidence_ids: z.array(z.string()),
      confidence: Percent.nullable(),
      reasoning: z.string(),
    }),
  ),
  messages: z.array(
    z.object({
      id: z.string().min(1),
      asked: z.string().nullable(),
      text: z.string(),
      at: z.string(),
      highlights: z.array(Range),
    }),
  ),
  evidence: z.array(
    z.object({
      id: z.string().min(1),
      source: z.object({ type: z.enum(SOURCE_TYPES), name: z.string(), short: z.string() }),
      file_name: z.string(),
      location: z.string(),
      missing: z.boolean(),
      dated_at: z.string().nullable(),
      // Why the document's date is outside the claim period, e.g. "earlier than the 08/03 injury".
      date_flag: z.string().nullable(),
      text: z.string(),
      highlights: z.array(Range),
    }),
  ),
  policies: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string(),
      chunk: z.string(),
      section: z.string(),
      text: z.string(),
      highlights: z.array(Range),
    }),
  ),
});
export type IssueAnalysisDto = z.infer<typeof IssueAnalysisSchema>;

/**
 * Claimant history — PLACEHOLDER (gap G9, Q14, Q24: the full row shape, the filter
 * parameters and the sort keys are not agreed). Built from the prototype's Claimant History
 * sample (js/prototype-new.js 881–990). Dates are calendar dates (YYYY-MM-DD). The filter
 * lists come with the answer, so the drawer shows what the server can filter on.
 */
export const HISTORY_DECISIONS = ['allow', 'deny', 'not_applicable'] as const;
export const HISTORY_FINAL_DECISIONS = ['same', 'subtype', 'decision'] as const;
export const HISTORY_DISCREPANCIES = [
  'contradictory_statement',
  'date_discrepancy',
  'employer_vs_claimant',
  'missing_document',
] as const;
export const HISTORY_SORTS = [
  'newest',
  'oldest',
  'conversation_low',
  'conversation_high',
  'documents_low',
  'documents_high',
] as const;
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Rating = z.number().int().min(1).max(5).nullable();

export const ClaimantHistorySchema = z.object({
  weeks: z.array(
    z.object({
      claim_id: z.string().min(1),
      week_ending: IsoDate,
      benefit_year: z.string(),
      eligible: z.boolean(),
      issues: z.array(
        z.object({
          type: z.string(),
          sub_issue: z.string().nullable(),
          decision: z.enum(HISTORY_DECISIONS),
        }),
      ),
      adjudicator: z.object({ id: z.string(), name: z.string() }),
      final_decision: z.enum(HISTORY_FINAL_DECISIONS),
      discrepancies: z.array(z.enum(HISTORY_DISCREPANCIES)),
      appeal: z.boolean(),
      conversation_quality: Rating,
      document_quality: Rating,
    }),
  ),
  options: z.object({
    benefit_years: z.array(
      z.object({ key: z.string(), starts: IsoDate, ends: IsoDate, current: z.boolean() }),
    ),
    weeks: z.array(z.object({ week_ending: IsoDate, benefit_year: z.string() })),
    issue_types: z.array(
      z.object({
        type: z.string(),
        label: z.string(),
        short_label: z.string(),
        sub_issues: z.array(z.string()),
      }),
    ),
    adjudicators: z.array(z.object({ id: z.string(), name: z.string(), is_current: z.boolean() })),
  }),
});
export type ClaimantHistoryDto = z.infer<typeof ClaimantHistorySchema>;
