import type { QueueItemDto, QueuePageDto, QueueSummaryDto } from '@/types/api/queue';
import type { QueuePage, QueueRow, QueueSummary } from '@/types/models';
import { initialsOf, maskSsn } from '@/utils/format';

/** API → UI models (docs/07 §4). The only place that knows the queue DTO field names. */
export function toQueueSummary(dto: QueueSummaryDto): QueueSummary {
  return {
    assigned: dto.assigned,
    dueToday: dto.due_today,
    dueTodayHighPriority: dto.due_today_high_priority,
    inProgress: dto.in_progress,
    inProgressAvgAgeDays: dto.in_progress_avg_age_days,
    completedToday: dto.completed_today,
    lastCompletedAt: dto.last_completed_at,
  };
}

export function toQueueRow(dto: QueueItemDto): QueueRow {
  return {
    claimId: dto.claim_id,
    claimantName: dto.claimant.name,
    initials: initialsOf(dto.claimant.name),
    maskedSsn: maskSsn(dto.claimant.ssn_last4),
    priority: dto.priority,
    status: dto.status,
    dueAt: dto.due_at,
    filedAt: dto.filed_at,
    filedOnTime: dto.filed_on_time,
    issueLabel: dto.issue_label,
    benefitWeekEnding: dto.benefit_week_ending,
    claimAmount: dto.claim_amount.amount,
    employerName: dto.employer_name,
    confidence: dto.confidence,
    documentCount: dto.document_count,
    latestNote: dto.latest_note,
    pinned: dto.pinned,
  };
}

export function toQueuePage(dto: QueuePageDto): QueuePage {
  return {
    rows: dto.items.map(toQueueRow),
    page: dto.page,
    pageSize: dto.page_size,
    total: dto.total,
    counts: {
      all: dto.counts.all,
      new: dto.counts.new,
      inProgress: dto.counts.in_progress,
      completed: dto.counts.completed,
      pinned: dto.counts.pinned,
    },
  };
}
