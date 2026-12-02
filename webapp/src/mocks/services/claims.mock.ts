/**
 * Mock claim file "server" (docs/04 §8, docs/06 §4.3). Every claim ID on the Dashboard opens
 * Paul Nader's sample (project owner decision, 1 Dec 2026); an unknown ID answers 404.
 * Flag resolutions are kept in memory for the session; a second resolve answers 409.
 */
import type { ClaimsService } from '@/api/claims';
import { toNoteBody, toResolveBody } from '@/api/claims';
import {
  toClaimDocument,
  toClaimFile,
  toClaimantHistory,
  toFlag,
  toIssueAnalysis,
  toNote,
  toReflectionSummary,
  toTurn,
} from '@/api/mappers/claims';
import type { FlagDto, NoteDto } from '@/types/api/claims';
import { demoAccounts } from '../fixtures/provisional/auth';
import { TZDate } from '@date-fns/tz';
import { issueAnalysis } from '../fixtures/placeholder/analysis';
import { sampleDocumentFile } from '../fixtures/placeholder/documentFiles';
import { claimantHistory, historyWeekOf } from '../fixtures/placeholder/history';
import { conversation } from '../fixtures/placeholder/conversation';
import { claimFile, claimFlags } from '../fixtures/provisional/claim-file';
import { reflectionState } from '../fixtures/provisional/reflection';
import { claimDocuments } from '../fixtures/provisional/documents';
import { queueClaims } from '../fixtures/provisional/queue';
import { getMockScenario } from '../scenario';
import { mockHttpError, simulate, type MockOptions } from '../simulate';

export interface MockClaimsOptions extends MockOptions {
  readonly timeZone: string;
}

const DAY = 24 * 60 * 60 * 1000;
/** The sample claimant (claim-file.ts). */
const PAUL_CLAIMANT_ID = 'cl-4821';

export function createMockClaimsService(options: MockClaimsOptions): ClaimsService {
  // Created at the first call, so "today" matches the Dashboard's mock claims.
  let rows: ReturnType<typeof queueClaims> | null = null;
  const flagsByClaim = new Map<string, FlagDto[]>();
  const notesByClaim = new Map<string, NoteDto[]>();
  let noteCount = 0;

  function row(claimId: string) {
    rows ??= queueClaims(options.now(), options.timeZone);
    const paul = rows[0];
    if (!paul) throw mockHttpError(404);
    // A previous week from Claimant History: Paul's sample with that week's dates, completed
    // (so read-only).
    const previous = historyWeekOf(claimId);
    if (previous !== null) {
      const [year = 0, month = 1, day = 1] = previous.split('-').map(Number);
      // Noon on that date in the agency time zone (never the computer's own zone).
      const weekEnding = new TZDate(year, month - 1, day, 12, 0, options.timeZone);
      return {
        ...paul.item,
        claim_id: claimId,
        status: 'completed' as const,
        benefit_week_ending: new Date(weekEnding.getTime()).toISOString(),
        filed_at: new Date(weekEnding.getTime() + DAY).toISOString(),
      };
    }
    if (!rows.some(({ item }) => item.claim_id === claimId)) throw mockHttpError(404);
    // Every claim opens Paul Nader's sample; its dates come from his Dashboard row.
    return { ...paul.item, claim_id: claimId };
  }

  function failIfScenario() {
    const scenario = getMockScenario();
    if (scenario === 'session-expired') throw mockHttpError(401);
    if (scenario === 'claim-error') throw mockHttpError(500);
  }

  function flags(claimId: string): FlagDto[] {
    const existing = flagsByClaim.get(claimId);
    if (existing) return existing;
    const fresh = claimFlags();
    flagsByClaim.set(claimId, fresh);
    return fresh;
  }

  return {
    get: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        return toClaimFile(claimFile(row(claimId)));
      }),
    getReflection: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        row(claimId);
        return toReflectionSummary(reflectionState(getMockScenario(), options.now()));
      }),
    listFlags: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        row(claimId);
        return flags(claimId).map(toFlag);
      }),
    resolveFlag: (claimId, flagId, input) =>
      simulate(options, () => {
        if (getMockScenario() === 'flag-resolve-fails') throw mockHttpError(500);
        row(claimId);
        const body = toResolveBody(input);
        const list = flags(claimId);
        const index = list.findIndex((flag) => flag.id === flagId);
        const flag = list[index];
        if (!flag) throw mockHttpError(404);
        if (flag.state !== 'open') throw mockHttpError(409);
        const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
        const saved: FlagDto = {
          ...flag,
          state: body.outcome,
          resolution: {
            note: body.note ?? null,
            by: {
              name: adjudicator?.user.name ?? 'Adjudicator',
              initials: adjudicator?.user.initials ?? 'AD',
            },
            at: options.now().toISOString(),
          },
        };
        list[index] = saved;
        return toFlag(saved);
      }),
    getConversation: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        if (getMockScenario() === 'conversation-error') throw mockHttpError(500);
        return conversation(row(claimId).filed_at, options.timeZone).map(toTurn);
      }),
    getHistory: (claimantId, filters) =>
      simulate(options, () => {
        failIfScenario();
        if (getMockScenario() === 'history-error') throw mockHttpError(500);
        // Every sample claim belongs to Paul Nader.
        if (claimantId !== PAUL_CLAIMANT_ID) throw mockHttpError(404);
        return toClaimantHistory(claimantHistory(filters));
      }),
    getAnalysis: (claimId, area) =>
      simulate(options, () => {
        failIfScenario();
        if (getMockScenario() === 'analysis-error') throw mockHttpError(500);
        const analysis = issueAnalysis(area, row(claimId).filed_at, options.timeZone);
        if (!analysis) throw mockHttpError(404);
        return toIssueAnalysis(analysis);
      }),
    listNotes: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        row(claimId);
        return (notesByClaim.get(claimId) ?? []).map(toNote);
      }),
    addNote: (claimId, input) =>
      simulate(options, () => {
        if (getMockScenario() === 'note-save-fails') throw mockHttpError(500);
        row(claimId);
        const body = toNoteBody(input);
        const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
        noteCount += 1;
        const note: NoteDto = {
          id: `note-${String(noteCount)}`,
          tag: body.tag,
          text: body.text,
          author: {
            name: adjudicator?.user.name ?? 'Adjudicator',
            initials: adjudicator?.user.initials ?? 'AD',
          },
          created_at: options.now().toISOString(),
        };
        // Newest first, as the API returns them.
        notesByClaim.set(claimId, [note, ...(notesByClaim.get(claimId) ?? [])]);
        return toNote(note);
      }),
    getDocumentContent: (claimId, documentId) =>
      simulate(options, async () => {
        failIfScenario();
        if (getMockScenario() === 'document-error') throw mockHttpError(500);
        row(claimId);
        const file = await sampleDocumentFile(documentId);
        if (!file) throw mockHttpError(404);
        return file;
      }),
    listDocuments: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        return claimDocuments(row(claimId).filed_at).map(toClaimDocument);
      }),
  };
}
