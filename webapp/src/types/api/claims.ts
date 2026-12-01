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

export const ReflectionSummarySchema = z.object({
  status: z.enum(RQ_STATUSES),
  decision_locked: z.boolean(),
  last_audit: z.object({ action: z.string(), at: z.string() }).nullable(),
});
export type ReflectionSummaryDto = z.infer<typeof ReflectionSummarySchema>;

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
