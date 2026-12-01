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

export type RqStatus =
  | 'need_review'
  | 'no_questions'
  | 'sent'
  | 'deadline_expired'
  | 'received'
  | 'handled'
  | 'proceeded'
  | 'closed';

export interface QualityRating {
  readonly score: number;
  readonly label: string;
}

export interface ReadinessPart {
  readonly got: number;
  readonly of: number;
}

export interface ReadinessIssue {
  readonly area: string;
  readonly label: string;
  readonly facts: ReadinessPart;
  readonly documents: ReadinessPart;
  readonly questions: ReadinessPart;
  readonly percent: number;
}

/** The claim file as the Overview and top bar use it (docs/07 §3 ClaimFileModel, part). */
export interface ClaimFile {
  readonly claimId: string;
  readonly status: ClaimStatus;
  readonly readOnly: boolean;
  readonly claimantName: string;
  readonly weekEnding: string;
  readonly filedAt: string;
  readonly glance: {
    readonly reportedCircumstance: string;
    readonly conversationQuality: QualityRating | null;
    readonly documentQuality: QualityRating | null;
    readonly criticalFacts: number;
    readonly unresolvedFacts: number;
    readonly documentsRequired: number;
    readonly documentsReceived: number;
  };
  readonly readiness: {
    readonly overallPercent: number;
    readonly issues: readonly ReadinessIssue[];
  };
  readonly issueCount: number;
  readonly decidedCount: number;
  readonly conclusion: { readonly headline: string; readonly paragraphs: readonly string[] };
}

/** One supporting fact found in a claimant answer (Overview Conversation tab). */
export interface TurnFact {
  readonly issue: string;
  readonly label: string;
  readonly value: string;
  readonly gap: boolean;
  readonly sources: readonly {
    readonly kind: 'conversation' | 'document' | 'none';
    readonly name: string;
  }[];
}

export interface Turn {
  readonly id: string;
  readonly sender: 'assistant' | 'claimant';
  readonly text: string;
  readonly at: string;
  readonly highlights: readonly {
    readonly start: number;
    readonly end: number;
    readonly issue: string;
  }[];
  readonly facts: readonly TurnFact[];
}

export interface ClaimDocument {
  readonly id: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number | null;
  readonly receivedAt: string;
  readonly kind: 'upload' | 'transcript' | 'employer' | 'agency';
}

export interface ReflectionSummary {
  readonly status: RqStatus;
  readonly locked: boolean;
  readonly lastAudit: { readonly action: string; readonly at: string } | null;
}

export type FlagSeverity = 'high' | 'medium' | 'low';
export type FlagState = 'open' | 'resolved' | 'no_resolution_needed';

export interface FlagResolution {
  readonly note: string | null;
  readonly byName: string;
  readonly byInitials: string;
  readonly at: string;
}

export interface Flag {
  readonly id: string;
  readonly severity: FlagSeverity;
  readonly title: string;
  readonly text: string;
  readonly state: FlagState;
  readonly resolution: FlagResolution | null;
}
