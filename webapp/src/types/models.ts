/** UI models (docs/07 §3). camelCase; built from the API DTOs by the mappers in api/. */

/** The signed-in staff member (docs/07 §1 Adjudicator). */
export interface User {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly email: string;
  readonly roles: readonly string[];
  readonly timeZone: string;
}

export type Priority = 'high' | 'medium' | 'low';
export type ClaimStatus = 'new' | 'in_progress' | 'completed';

/** Queue summary cards (docs/07 §1 QueueSummary; DI-FR-DB-02). */
export interface QueueSummary {
  readonly assigned: number;
  readonly dueToday: number;
  readonly dueTodayHighPriority: number;
  readonly inProgress: number;
  readonly inProgressAvgAgeDays: number;
  readonly completedToday: number;
  /** ISO instant of the last completion today, or null. */
  readonly lastCompletedAt: string | null;
}

/** One Dashboard row (docs/07 §3 QueueRow). Display values are formatted in the view. */
export interface QueueRow {
  readonly claimId: string;
  readonly claimantName: string;
  readonly initials: string;
  /** XXX-XX-1234 (only the last four digits reach the browser). */
  readonly maskedSsn: string;
  readonly priority: Priority;
  readonly status: ClaimStatus;
  readonly dueAt: string;
  readonly filedAt: string;
  readonly filedOnTime: boolean;
  readonly issueLabel: string;
  readonly benefitWeekEnding: string;
  readonly claimAmount: number;
  readonly employerName: string;
  /** 0–100, or null when the AI gave no score. */
  readonly confidence: number | null;
  readonly documentCount: number;
  readonly latestNote: string | null;
  readonly pinned: boolean;
}

export interface QueueCounts {
  readonly all: number;
  readonly new: number;
  readonly inProgress: number;
  readonly completed: number;
  readonly pinned: number;
}

export interface QueuePage {
  readonly rows: readonly QueueRow[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly counts: QueueCounts;
}
