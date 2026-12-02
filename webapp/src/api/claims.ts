/**
 * Claim file service (docs/06 §4.3). PROVISIONAL / PLACEHOLDER contract (gaps G1, G4).
 * Claim IDs are opaque; they are escaped in every path.
 */
import type { AxiosInstance } from 'axios';
import {
  ClaimDocumentListSchema,
  ClaimFileSchema,
  ClaimantHistorySchema,
  ConversationSchema,
  CreateNoteRequestSchema,
  NoteListSchema,
  NoteSchema,
  FlagListSchema,
  FlagSchema,
  IssueAnalysisSchema,
  ReflectionSummarySchema,
  ResolveFlagRequestSchema,
} from '@/types/api/claims';
import type {
  ClaimDocument,
  ClaimFile,
  ClaimantHistory,
  Flag,
  HistoryFilters,
  IssueAnalysis,
  Note,
  ReflectionSummary,
  Turn,
} from '@/types/models';
import {
  toClaimDocument,
  toClaimFile,
  toClaimantHistory,
  toFlag,
  toIssueAnalysis,
  toNote,
  toReflectionSummary,
  toTurn,
} from './mappers/claims';
import { buildRequest, parseResponse } from './parse';

export interface ResolveFlagInput {
  readonly outcome: 'resolved' | 'no_resolution_needed';
  /** Optional; ignored for "no resolution needed". */
  readonly note?: string;
}

export interface ClaimsService {
  get(claimId: string): Promise<ClaimFile>;
  getReflection(claimId: string): Promise<ReflectionSummary>;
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

export function createRealClaimsService(http: AxiosInstance): ClaimsService {
  const claim = (claimId: string) => `/claims/${encodeURIComponent(claimId)}`;
  return {
    async get(claimId) {
      const response = await http.get(claim(claimId));
      return toClaimFile(parseResponse(ClaimFileSchema, response.data));
    },
    async getReflection(claimId) {
      const response = await http.get(`${claim(claimId)}/reflection`);
      return toReflectionSummary(parseResponse(ReflectionSummarySchema, response.data));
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
  };
}
