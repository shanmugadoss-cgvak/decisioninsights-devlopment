/**
 * Claim file service (docs/06 §4.3). PROVISIONAL / PLACEHOLDER contract (gaps G1, G4).
 * Claim IDs are opaque; they are escaped in every path.
 */
import type { AxiosInstance } from 'axios';
import {
  AddQuestionRequestSchema,
  AddReasoningRequestSchema,
  CallAnswersRequestSchema,
  ClaimDocumentListSchema,
  ClaimFileSchema,
  ClaimantHistorySchema,
  CompleteDecisionRequestSchema,
  CompleteDecisionSchema,
  ContactAttemptRequestSchema,
  ConversationSchema,
  CreateNoteRequestSchema,
  DecisionDraftSchema,
  NoteListSchema,
  NoteSchema,
  FlagListSchema,
  FlagSchema,
  IssueAnalysisSchema,
  ReflectionStateSchema,
  ResolveFlagRequestSchema,
  RqQuestionSchema,
  SaveIssueDraftRequestSchema,
  SendQuestionsRequestSchema,
} from '@/types/api/claims';
import type {
  ClaimDocument,
  ClaimFile,
  ClaimantHistory,
  CompleteResult,
  DecisionDraft,
  Flag,
  HistoryFilters,
  IssueAnalysis,
  IssueDraftEdit,
  Note,
  ReflectionState,
  RqQuestion,
  Turn,
} from '@/types/models';
import {
  toClaimDocument,
  toClaimFile,
  toClaimantHistory,
  toCompleteResult,
  toDecisionDraft,
  toFlag,
  toIssueAnalysis,
  toNote,
  toReflectionState,
  toRqQuestion,
  toTurn,
} from './mappers/claims';
import { buildRequest, parseResponse } from './parse';

/** One answer typed on a call (Save Responses). */
export interface CallAnswer {
  readonly questionId: string;
  readonly answer: string;
}

export interface ResolveFlagInput {
  readonly outcome: 'resolved' | 'no_resolution_needed';
  /** Optional; ignored for "no resolution needed". */
  readonly note?: string;
}

export interface ClaimsService {
  get(claimId: string): Promise<ClaimFile>;
  getReflection(claimId: string): Promise<ReflectionState>;
  /** Adds an adjudicator question (DI-FR-RQ-06); the fact code waits for Q23. */
  addQuestion(claimId: string, text: string): Promise<RqQuestion>;
  /** Removes an unsent adjudicator question; 409 otherwise (DI-FR-RQ-06). */
  removeQuestion(claimId: string, questionId: string): Promise<void>;
  /** Send to Claimant (DI-FR-RQ-08): the server sets the deadline and locks the decision. */
  sendQuestions(claimId: string, questionIds: readonly string[]): Promise<ReflectionState>;
  /** Skip Questions (DI-FR-RQ-16): audited on the server. */
  proceedWithout(claimId: string): Promise<ReflectionState>;
  /** The adjudicator opened the claimant's answers (DI-FR-RQ-20, Q13). */
  markResponsesViewed(claimId: string): Promise<void>;
  /** Log attempt (DI-FR-RQ-11, -12): the first one opens the call-back window; 409 at the limit. */
  logContactAttempt(claimId: string, input: { readonly note: string }): Promise<ReflectionState>;
  /** Save Responses (DI-FR-RQ-14): the answers given on the call; the step becomes handled. */
  saveCallAnswers(claimId: string, answers: readonly CallAnswer[]): Promise<ReflectionState>;
  listFlags(claimId: string): Promise<Flag[]>;
  resolveFlag(claimId: string, flagId: string, input: ResolveFlagInput): Promise<Flag>;
  /** PLACEHOLDER shape (G5). */
  getConversation(claimId: string): Promise<Turn[]>;
  listDocuments(claimId: string): Promise<ClaimDocument[]>;
  /**
   * One document's file, fetched with the sign-in token (DI-FR-DV-05): never a public link.
   * The type is the server's Content-Type.
   */
  getDocumentContent(claimId: string, documentId: string): Promise<Blob>;
  /** Newest first. */
  listNotes(claimId: string): Promise<Note[]>;
  addNote(claimId: string, input: { readonly tag: string; readonly text: string }): Promise<Note>;
  /** One issue's analysis — PLACEHOLDER shape (G6, Q11). */
  getAnalysis(claimId: string, area: string): Promise<IssueAnalysis>;
  /** The claimant's previous weeks, filtered on the server — PLACEHOLDER shape (G9). */
  getHistory(claimantId: string, filters: HistoryFilters): Promise<ClaimantHistory>;
  /** The decision draft with its version (DI-FR-DC-*; PLACEHOLDER, G7). */
  getDecision(claimId: string): Promise<DecisionDraft>;
  /** Autosave of one issue (DI-FR-DC-18): If-Match; 409 locked or submitted, 412 stale. */
  saveIssueDraft(
    claimId: string,
    area: string,
    edit: IssueDraftEdit,
    version: string,
  ): Promise<DecisionDraft>;
  /** Add to Reasoning (DI-FR-DC-11): 409 once the reasoning is accepted. */
  addReasoning(claimId: string, area: string, text: string): Promise<DecisionDraft>;
  /** Accept Reasoning (DI-FR-DC-10): final. */
  acceptReasoning(claimId: string, area: string): Promise<DecisionDraft>;
  /** Submit one issue (DI-FR-DC-15): If-Match; the issue locks. 409 locked, 412 stale, 422 incomplete. */
  submitIssue(claimId: string, area: string, version: string): Promise<DecisionDraft>;
  /**
   * Complete (DI-FR-CP-06; PLACEHOLDER, G8): every issue must be submitted. The same
   * Idempotency-Key replays the first answer, so a double submit makes one determination
   * (N15). 409 locked or already completed, 422 an issue not submitted.
   */
  completeDecision(
    claimId: string,
    input: { readonly note: string },
    idempotencyKey: string,
  ): Promise<CompleteResult>;
}

/**
 * The history query string (PRD §8.5 parameter names; PLACEHOLDER, G9): lists are
 * comma-separated, empty filters are left out, Match only with two or more issue types.
 */
export function toHistoryParams(filters: HistoryFilters): URLSearchParams {
  const params = new URLSearchParams();
  const list = (name: string, values: readonly string[]) => {
    if (values.length > 0) params.set(name, values.join(','));
  };
  list('benefitYears', filters.benefitYears);
  list('weeks', filters.weeks);
  list('issues', filters.issues);
  if (filters.issues.length > 1) params.set('match', filters.match);
  list('subIssues', filters.subIssues);
  list('decisions', filters.decisions);
  list('discrepancies', filters.discrepancies);
  list('finalDecision', filters.finalDecisions);
  list('adjudicators', filters.adjudicators);
  params.set('sort', filters.sort);
  return params;
}

/** The request body for a new note (trimmed, 1–500 characters). */
export function toNoteBody(input: { readonly tag: string; readonly text: string }) {
  return buildRequest(CreateNoteRequestSchema, { tag: input.tag, text: input.text.trim() });
}

/** The request body for a resolve: the note only when resolving and not blank. */
export function toResolveBody(input: ResolveFlagInput) {
  const note = input.note?.trim() ?? '';
  return buildRequest(ResolveFlagRequestSchema, {
    outcome: input.outcome,
    ...(input.outcome === 'resolved' && note !== '' ? { note } : {}),
  });
}

/** The request body for an added question: trimmed text only. */
export function toAddQuestionBody(text: string) {
  return buildRequest(AddQuestionRequestSchema, { text: text.trim() });
}

/** The request body for Log attempt: the additional message only when not blank. */
export function toContactAttemptBody(input: { readonly note: string }) {
  const note = input.note.trim();
  return buildRequest(ContactAttemptRequestSchema, {
    outcome: 'no_answer',
    message_left: true,
    ...(note === '' ? {} : { note }),
  });
}

/** The request body for Save Responses: each ticked question with its trimmed answer. */
export function toCallAnswersBody(answers: readonly CallAnswer[]) {
  return buildRequest(CallAnswersRequestSchema, {
    answers: answers.map((item) => ({ question_id: item.questionId, answer: item.answer.trim() })),
  });
}

/** The autosave body of one issue: the override sub type by its code. */
export function toIssueDraftBody(edit: IssueDraftEdit) {
  return buildRequest(SaveIssueDraftRequestSchema, {
    accept_subtype: edit.acceptSubtype,
    accept_decision: edit.acceptDecision,
    subtype_code: edit.acceptSubtype ? null : (edit.subtype?.code ?? null),
    decision: edit.acceptDecision ? null : edit.decision,
    your_reasoning: edit.yourReasoning,
    determination_text: edit.determinationText,
  });
}

/** The request body for Add to Reasoning: trimmed text only. */
export function toAddReasoningBody(text: string) {
  return buildRequest(AddReasoningRequestSchema, { text: text.trim() });
}

/** The request body for Complete: the trimmed note, left out when empty. */
export function toCompleteBody(input: { readonly note: string }) {
  const note = input.note.trim();
  return buildRequest(CompleteDecisionRequestSchema, note === '' ? {} : { note });
}

/** The request body for Send to Claimant: the ticked question IDs only. */
export function toSendBody(questionIds: readonly string[]) {
  return buildRequest(SendQuestionsRequestSchema, { question_ids: [...questionIds] });
}

export function createRealClaimsService(http: AxiosInstance): ClaimsService {
  const claim = (claimId: string) => `/claims/${encodeURIComponent(claimId)}`;
  const issue = (claimId: string, area: string) =>
    `${claim(claimId)}/decision/issues/${encodeURIComponent(area)}`;
  return {
    async get(claimId) {
      const response = await http.get(claim(claimId));
      return toClaimFile(parseResponse(ClaimFileSchema, response.data));
    },
    async getReflection(claimId) {
      const response = await http.get(`${claim(claimId)}/reflection`);
      return toReflectionState(parseResponse(ReflectionStateSchema, response.data));
    },
    async addQuestion(claimId, text) {
      const response = await http.post(
        `${claim(claimId)}/reflection/questions`,
        toAddQuestionBody(text),
      );
      return toRqQuestion(parseResponse(RqQuestionSchema, response.data));
    },
    async removeQuestion(claimId, questionId) {
      await http.delete(`${claim(claimId)}/reflection/questions/${encodeURIComponent(questionId)}`);
    },
    async sendQuestions(claimId, questionIds) {
      const response = await http.post(
        `${claim(claimId)}/reflection/send`,
        toSendBody(questionIds),
      );
      return toReflectionState(parseResponse(ReflectionStateSchema, response.data));
    },
    async proceedWithout(claimId) {
      const response = await http.post(`${claim(claimId)}/reflection/proceed-without`);
      return toReflectionState(parseResponse(ReflectionStateSchema, response.data));
    },
    async markResponsesViewed(claimId) {
      await http.post(`${claim(claimId)}/reflection/responses-viewed`);
    },
    async logContactAttempt(claimId, input) {
      const response = await http.post(
        `${claim(claimId)}/reflection/contact-attempts`,
        toContactAttemptBody(input),
      );
      return toReflectionState(parseResponse(ReflectionStateSchema, response.data));
    },
    async saveCallAnswers(claimId, answers) {
      const response = await http.post(
        `${claim(claimId)}/reflection/handled`,
        toCallAnswersBody(answers),
      );
      return toReflectionState(parseResponse(ReflectionStateSchema, response.data));
    },
    async listFlags(claimId) {
      const response = await http.get(`${claim(claimId)}/flags`);
      return parseResponse(FlagListSchema, response.data).map(toFlag);
    },
    async resolveFlag(claimId, flagId, input) {
      const response = await http.post(
        `${claim(claimId)}/flags/${encodeURIComponent(flagId)}/resolve`,
        toResolveBody(input),
      );
      return toFlag(parseResponse(FlagSchema, response.data));
    },
    async getConversation(claimId) {
      const response = await http.get(`${claim(claimId)}/conversation`);
      return parseResponse(ConversationSchema, response.data).messages.map(toTurn);
    },
    async listDocuments(claimId) {
      const response = await http.get(`${claim(claimId)}/documents`);
      return parseResponse(ClaimDocumentListSchema, response.data).map(toClaimDocument);
    },
    async getDocumentContent(claimId, documentId) {
      const response = await http.get<Blob>(
        `${claim(claimId)}/documents/${encodeURIComponent(documentId)}/content`,
        { responseType: 'blob' },
      );
      return response.data;
    },
    async listNotes(claimId) {
      const response = await http.get(`${claim(claimId)}/notes`);
      return parseResponse(NoteListSchema, response.data).map(toNote);
    },
    async addNote(claimId, input) {
      const response = await http.post(`${claim(claimId)}/notes`, toNoteBody(input));
      return toNote(parseResponse(NoteSchema, response.data));
    },
    async getHistory(claimantId, filters) {
      const response = await http.get(`/claimants/${encodeURIComponent(claimantId)}/history`, {
        params: toHistoryParams(filters),
      });
      return toClaimantHistory(parseResponse(ClaimantHistorySchema, response.data));
    },
    async getAnalysis(claimId, area) {
      const response = await http.get(
        `${claim(claimId)}/issues/${encodeURIComponent(area)}/analysis`,
      );
      return toIssueAnalysis(parseResponse(IssueAnalysisSchema, response.data));
    },
    async getDecision(claimId) {
      const response = await http.get(`${claim(claimId)}/decision`);
      return toDecisionDraft(parseResponse(DecisionDraftSchema, response.data));
    },
    async saveIssueDraft(claimId, area, edit, version) {
      const response = await http.put(issue(claimId, area), toIssueDraftBody(edit), {
        headers: { 'If-Match': version },
      });
      return toDecisionDraft(parseResponse(DecisionDraftSchema, response.data));
    },
    async addReasoning(claimId, area, text) {
      const response = await http.post(
        `${issue(claimId, area)}/reasoning`,
        toAddReasoningBody(text),
      );
      return toDecisionDraft(parseResponse(DecisionDraftSchema, response.data));
    },
    async acceptReasoning(claimId, area) {
      const response = await http.post(`${issue(claimId, area)}/reasoning/accept`);
      return toDecisionDraft(parseResponse(DecisionDraftSchema, response.data));
    },
    async submitIssue(claimId, area, version) {
      const response = await http.post(`${issue(claimId, area)}/submit`, undefined, {
        headers: { 'If-Match': version },
      });
      return toDecisionDraft(parseResponse(DecisionDraftSchema, response.data));
    },
    async completeDecision(claimId, input, idempotencyKey) {
      const response = await http.post(`${claim(claimId)}/determination`, toCompleteBody(input), {
        headers: { 'Idempotency-Key': idempotencyKey },
      });
      return toCompleteResult(parseResponse(CompleteDecisionSchema, response.data));
    },
  };
}
