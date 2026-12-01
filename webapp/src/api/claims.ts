/**
 * Claim file service (docs/06 §4.3). PROVISIONAL / PLACEHOLDER contract (gaps G1, G4).
 * Claim IDs are opaque; they are escaped in every path.
 */
import type { AxiosInstance } from 'axios';
import {
  ClaimDocumentListSchema,
  ClaimFileSchema,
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
  Flag,
  IssueAnalysis,
  Note,
  ReflectionSummary,
  Turn,
} from '@/types/models';
import {
  toClaimDocument,
  toClaimFile,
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
  /** Newest first. */
  listNotes(claimId: string): Promise<Note[]>;
  addNote(claimId: string, input: { readonly tag: string; readonly text: string }): Promise<Note>;
  /** One issue's analysis — PLACEHOLDER shape (G6, Q11). */
  getAnalysis(claimId: string, area: string): Promise<IssueAnalysis>;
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
    async listNotes(claimId) {
      const response = await http.get(`${claim(claimId)}/notes`);
      return parseResponse(NoteListSchema, response.data).map(toNote);
    },
    async addNote(claimId, input) {
      const response = await http.post(`${claim(claimId)}/notes`, toNoteBody(input));
      return toNote(parseResponse(NoteSchema, response.data));
    },
    async getAnalysis(claimId, area) {
      const response = await http.get(
        `${claim(claimId)}/issues/${encodeURIComponent(area)}/analysis`,
      );
      return toIssueAnalysis(parseResponse(IssueAnalysisSchema, response.data));
    },
  };
}
