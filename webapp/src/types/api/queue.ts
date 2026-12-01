/**
 * Queue (Dashboard) contract — PROVISIONAL, not confirmed by the backend (docs/06 §4.2, gap G3).
 *
 * Paths from Spec §5.3 / PRD §8.5: GET /queue/summary, GET /queue,
 * PUT and DELETE /me/pinned-claims/{claimId}. Field names follow the PRD's snake_case DTO
 * convention (docs/06 §2, gap G1); query parameter names are as listed in docs/06 §4.2.
 * The mapper in api/mappers/queue.ts absorbs any change. Only the last four SSN digits are
 * ever sent (docs/07 §6).
 */
import { z } from 'zod';

export const PRIORITIES = ['high', 'medium', 'low'] as const;
export const CLAIM_STATUSES = ['new', 'in_progress', 'completed'] as const;
export const QUEUE_TABS = ['all', 'new', 'in_progress', 'completed', 'pinned'] as const;
export const QUEUE_SORT_KEYS = [
  'name',
  'claimId',
  'priority',
  'status',
  'due',
  'confidence',
] as const;

export type PriorityDto = (typeof PRIORITIES)[number];
export type ClaimStatusDto = (typeof CLAIM_STATUSES)[number];
export type QueueTab = (typeof QUEUE_TABS)[number];
export type QueueSortKey = (typeof QUEUE_SORT_KEYS)[number];

export const QueueSummarySchema = z.object({
  assigned: z.number().int().nonnegative(),
  due_today: z.number().int().nonnegative(),
  due_today_high_priority: z.number().int().nonnegative(),
  in_progress: z.number().int().nonnegative(),
  in_progress_avg_age_days: z.number().nonnegative(),
  completed_today: z.number().int().nonnegative(),
  last_completed_at: z.string().nullable(),
});
export type QueueSummaryDto = z.infer<typeof QueueSummarySchema>;

export const QueueItemSchema = z.object({
  claim_id: z.string().min(1),
  claimant: z.object({
    id: z.string(),
    name: z.string(),
    ssn_last4: z.string().regex(/^\d{4}$/),
  }),
  priority: z.enum(PRIORITIES),
  status: z.enum(CLAIM_STATUSES),
  due_at: z.string(),
  filed_at: z.string(),
  filed_on_time: z.boolean(),
  issue_label: z.string(),
  benefit_week_ending: z.string(),
  claim_amount: z.object({ amount: z.number(), currency: z.literal('USD') }),
  employer_name: z.string(),
  confidence: z.number().min(0).max(100).nullable(),
  confidence_band: z.enum(['HIGH', 'REVIEW', 'ESCALATE']).nullable(),
  document_count: z.number().int().nonnegative(),
  latest_note: z.string().nullable(),
  pinned: z.boolean(),
});
export type QueueItemDto = z.infer<typeof QueueItemSchema>;

export const QueuePageSchema = z.object({
  items: z.array(QueueItemSchema),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  counts: z.object({
    all: z.number().int().nonnegative(),
    new: z.number().int().nonnegative(),
    in_progress: z.number().int().nonnegative(),
    completed: z.number().int().nonnegative(),
    pinned: z.number().int().nonnegative(),
  }),
});
export type QueuePageDto = z.infer<typeof QueuePageSchema>;

/** Query string of GET /queue (docs/06 §4.2). Dates are YYYY-MM-DD in the agency time zone. */
export const QueueQuerySchema = z.strictObject({
  tab: z.enum(QUEUE_TABS),
  claimId: z.string().optional(),
  claimant: z.string().optional(),
  q: z.string().optional(),
  priority: z.enum(PRIORITIES).optional(),
  dueFrom: z.iso.date().optional(),
  dueTo: z.iso.date().optional(),
  filedFrom: z.iso.date().optional(),
  filedTo: z.iso.date().optional(),
  sort: z
    .string()
    .regex(/^-?(name|claimId|priority|status|due|confidence)$/)
    .optional(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive().max(50),
});
export type QueueQueryDto = z.infer<typeof QueueQuerySchema>;
