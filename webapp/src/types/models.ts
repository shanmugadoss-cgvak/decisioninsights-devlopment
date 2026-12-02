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
  /** Opaque claimant ID (for the Claimant History call; never put in a URL). */
  readonly claimantId: string;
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
  readonly issues: readonly Issue[];
  readonly conclusion: { readonly headline: string; readonly paragraphs: readonly string[] };
  /** Relevant Timeline (DI-FR-RL-02): dated events, oldest first. */
  readonly timeline: readonly TimelineEvent[];
  /** Document List / Evidence Gap (DI-FR-RL-03). */
  readonly evidence: readonly EvidenceRow[];
}

export interface TimelineEvent {
  readonly id: string;
  readonly from: string;
  /** The end of a date range; null for one day. */
  readonly to: string | null;
  readonly text: string;
  readonly collectedAt: string;
  readonly source: string;
}

export interface EvidenceRow {
  readonly description: string;
  readonly required: number;
  readonly received: number;
  readonly complete: boolean;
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

export interface RqAnswer {
  readonly text: string;
  readonly at: string;
  /** The claimant who answered. */
  readonly by: string;
  /** The adjudicator who recorded it on a call; null when the claimant answered online. */
  readonly onBehalfOf: string | null;
  readonly source: 'claimant' | 'call';
  /** Names of documents the claimant uploaded with the answer. */
  readonly documents: readonly string[];
}

export interface RqQuestion {
  readonly id: string;
  readonly text: string;
  readonly origin: 'ai' | 'adjudicator';
  readonly followUp: boolean;
  readonly state: 'suggested' | 'sent' | 'answered';
  readonly answer: RqAnswer | null;
}

export type HowProceeded =
  'sent_to_claimant' | 'called_claimant' | 'skipped' | 'no_reply' | 'no_contact';

export interface RqRound {
  readonly round: number;
  readonly channel: 'portal' | 'email' | 'phone';
  readonly sentAt: string | null;
  readonly questions: readonly RqQuestion[];
}

export interface ContactAttempt {
  readonly type: 'call' | 'email';
  readonly outcome: 'answered' | 'no_answer' | 'sent';
  readonly messageLeft: boolean;
  readonly note: string | null;
  readonly at: string;
}

/** The reflection-question state; the server owns the status, the deadlines and the lock. */
export interface ReflectionState {
  readonly status: RqStatus;
  readonly locked: boolean;
  readonly lastAudit: { readonly action: string; readonly at: string } | null;
  readonly maxRounds: number;
  readonly currentRound: number;
  readonly sentAt: string | null;
  readonly deadlineAt: string | null;
  readonly callWindowEndsAt: string | null;
  /** The call-back deadline the next unanswered call would set (server, PLACEHOLDER G10). */
  readonly callBackBy: string | null;
  readonly maxCallAttempts: number;
  readonly suggested: readonly RqQuestion[];
  readonly rounds: readonly RqRound[];
  readonly contactAttempts: readonly ContactAttempt[];
  readonly howProceeded: HowProceeded | null;
  readonly responsesViewed: boolean;
  readonly closeReason: 'deadline' | 'call_window' | null;
}

export type OverrideDecision = 'allow' | 'deny' | 'clear';
export type IssueOutcome = 'allowed' | 'denied' | 'cleared';

export interface SubtypeOption {
  readonly code: number;
  readonly label: string;
}

/** An addition to the AI reasoning: read-only once saved (DI-FR-DC-11). */
export interface ReasoningAddition {
  readonly id: string;
  readonly text: string;
  readonly author: string;
  readonly at: string;
}

/** The adjudicator's choices that the draft autosaves (DI-FR-DC-18). */
export interface IssueDraftEdit {
  readonly acceptSubtype: boolean;
  readonly acceptDecision: boolean;
  /** The override sub type; null while the AI value is accepted or none is picked yet. */
  readonly subtype: SubtypeOption | null;
  /** The override decision; null while the AI value is accepted or none is picked yet. */
  readonly decision: OverrideDecision | null;
  readonly yourReasoning: string;
  readonly determinationText: string;
}

/** One issue of the decision draft (docs/07 §1.1; PLACEHOLDER, G7). */
export interface IssueDraft extends IssueDraftEdit {
  readonly area: string;
  /** The AI-suggested determination text, for Reset (DI-FR-DC-13). */
  readonly aiDeterminationText: string;
  readonly subtypeOptions: readonly SubtypeOption[];
  readonly reasoningAccepted: boolean;
  readonly reasoningAdditions: readonly ReasoningAddition[];
  readonly submittedAt: string | null;
  readonly outcome: IssueOutcome | null;
  readonly override: boolean;
}

/** The decision draft; the server owns it and its version (If-Match). */
export interface DecisionDraft {
  readonly version: string;
  readonly issues: readonly IssueDraft[];
  readonly updatedAt: string;
}

/** The answer to Complete (POST …/determination; PLACEHOLDER, G8). */
export interface CompleteResult {
  readonly determinationId: string;
  readonly issuedAt: string;
  readonly claimStatus: 'completed';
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

export type Recommendation = 'allow' | 'deny' | 'no_issue' | 'insufficient_basis';

/** One row of an issue's Facts table (DI-FR-EL-08). */
export interface IssueFact {
  readonly question: string;
  readonly answer: string | null;
  /** Shown as the raw remark, e.g. ESTABLISHED, NOT_PROVIDED. */
  readonly status: string;
  readonly evidence: string | null;
  readonly confidence: number | null;
}

/** An eligibility issue (docs/07 §1 Issue, §3 IssueView). */
export interface Issue {
  readonly area: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly decision: 'pending' | 'allowed' | 'denied' | 'cleared';
  readonly claimantAnswer: boolean | null;
  readonly aiFinding: boolean | null;
  readonly subtype: { readonly code: number; readonly label: string } | null;
  readonly recommendation: Recommendation;
  readonly confidence: number | null;
  readonly facts: readonly IssueFact[];
  readonly conclusion: {
    readonly headline: string;
    readonly text: string;
    readonly reason: string;
    readonly keyFindings: readonly { readonly title: string; readonly detail: string }[];
  };
  readonly conversationTurnIds: readonly string[];
  readonly documentIds: readonly string[];
}

/** A claim note (docs/07 §1 Note): tag is "general", "decision" or an issue area. */
export interface Note {
  readonly id: string;
  readonly tag: string;
  readonly text: string;
  readonly authorName: string;
  readonly authorInitials: string;
  readonly createdAt: string;
}

/** A highlighted range of text (start inclusive, end exclusive). */
export interface TextRange {
  readonly start: number;
  readonly end: number;
}

export type FactStatus = 'established' | 'partial' | 'disputed' | 'missing';
export type EvidenceStance = 'supports' | 'contradicts' | 'partial';
export type SourceType = 'hospital' | 'doctor' | 'work_search' | 'employer' | 'schedule' | 'other';

/** One fact of an issue's analysis (DI-FR-AN-02 … 05). */
export interface AnalysisFact {
  readonly ref: string;
  readonly question: string;
  readonly value: string;
  readonly status: FactStatus;
  readonly note: string | null;
  readonly confidence: number | null;
  readonly sources: readonly { readonly kind: 'conversation' | 'document'; readonly ref: string }[];
  readonly messageIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly stances: readonly { readonly evidenceId: string; readonly stance: EvidenceStance }[];
  readonly policyIds: readonly string[];
}

export interface AnalysisFinding {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly factRefs: readonly string[];
  readonly leadFactRef: string;
  readonly policyId: string;
  readonly evidenceIds: readonly string[];
  readonly confidence: number | null;
  readonly reasoning: string;
}

/** The claimant's words, verbatim, with the question asked. */
export interface AnalysisMessage {
  readonly id: string;
  readonly asked: string | null;
  readonly text: string;
  readonly at: string;
  readonly highlights: readonly TextRange[];
}

export interface AnalysisEvidence {
  readonly id: string;
  readonly source: { readonly type: SourceType; readonly name: string; readonly short: string };
  readonly fileName: string;
  readonly location: string;
  readonly missing: boolean;
  readonly datedAt: string | null;
  readonly dateFlag: string | null;
  readonly text: string;
  readonly highlights: readonly TextRange[];
}

export interface AnalysisPolicy {
  readonly id: string;
  readonly title: string;
  readonly chunk: string;
  readonly section: string;
  readonly text: string;
  readonly highlights: readonly TextRange[];
}

/** One issue's analysis package (docs/06 §4.4; PLACEHOLDER, G6). */
export interface IssueAnalysis {
  readonly area: string;
  readonly confidence: number | null;
  readonly facts: readonly AnalysisFact[];
  readonly findings: readonly AnalysisFinding[];
  readonly messages: readonly AnalysisMessage[];
  readonly evidence: readonly AnalysisEvidence[];
  readonly policies: readonly AnalysisPolicy[];
}

export type HistoryDecision = 'allow' | 'deny' | 'not_applicable';
export type HistoryFinalDecision = 'same' | 'subtype' | 'decision';
export type HistoryDiscrepancy =
  'contradictory_statement' | 'date_discrepancy' | 'employer_vs_claimant' | 'missing_document';
export type HistorySort =
  | 'newest'
  | 'oldest'
  | 'conversation_low'
  | 'conversation_high'
  | 'documents_low'
  | 'documents_high';

/** One previous week of the claimant (docs/07 §1.1 HistoryWeek; PLACEHOLDER, G9). */
export interface HistoryWeek {
  readonly claimId: string;
  /** Calendar date, YYYY-MM-DD. */
  readonly weekEnding: string;
  readonly benefitYear: string;
  readonly eligible: boolean;
  readonly issues: readonly {
    readonly type: string;
    readonly subIssue: string | null;
    readonly decision: HistoryDecision;
  }[];
  readonly adjudicator: { readonly id: string; readonly name: string };
  readonly finalDecision: HistoryFinalDecision;
  readonly discrepancies: readonly HistoryDiscrepancy[];
  readonly appeal: boolean;
  readonly conversationQuality: number | null;
  readonly documentQuality: number | null;
}

export interface HistoryOptions {
  readonly benefitYears: readonly {
    readonly key: string;
    readonly starts: string;
    readonly ends: string;
    readonly current: boolean;
  }[];
  readonly weeks: readonly { readonly weekEnding: string; readonly benefitYear: string }[];
  readonly issueTypes: readonly {
    readonly type: string;
    readonly label: string;
    readonly shortLabel: string;
    readonly subIssues: readonly string[];
  }[];
  readonly adjudicators: readonly {
    readonly id: string;
    readonly name: string;
    readonly isCurrent: boolean;
  }[];
}

export interface ClaimantHistory {
  readonly weeks: readonly HistoryWeek[];
  readonly options: HistoryOptions;
}

/** The Claimant History filters (DI-FR-HI-02 … 11); sent as query parameters. */
export interface HistoryFilters {
  readonly benefitYears: readonly string[];
  readonly weeks: readonly string[];
  readonly issues: readonly string[];
  readonly match: 'any' | 'all';
  readonly subIssues: readonly string[];
  readonly decisions: readonly HistoryDecision[];
  /** Discrepancy codes, plus "none" for weeks without one. */
  readonly discrepancies: readonly (HistoryDiscrepancy | 'none')[];
  readonly finalDecisions: readonly HistoryFinalDecision[];
  readonly adjudicators: readonly string[];
  readonly sort: HistorySort;
}
