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
  toFlag,
  toIssueAnalysis,
  toNote,
  toReflectionSummary,
  toTurn,
} from '@/api/mappers/claims';
import type { FlagDto, NoteDto, ReflectionSummaryDto } from '@/types/api/claims';
import { demoAccounts } from '../fixtures/provisional/auth';
import { issueAnalysis } from '../fixtures/placeholder/analysis';
import { conversation } from '../fixtures/placeholder/conversation';
import { claimFile, claimFlags } from '../fixtures/provisional/claim-file';
import { claimDocuments } from '../fixtures/provisional/documents';
import { queueClaims } from '../fixtures/provisional/queue';
import { getMockScenario } from '../scenario';
import { mockHttpError, simulate, type MockOptions } from '../simulate';

export interface MockClaimsOptions extends MockOptions {
  readonly timeZone: string;
}

const MINUTE = 60_000;

export function createMockClaimsService(options: MockClaimsOptions): ClaimsService {
  // Created at the first call, so "today" matches the Dashboard's mock claims.
  let rows: ReturnType<typeof queueClaims> | null = null;
  const flagsByClaim = new Map<string, FlagDto[]>();
  const notesByClaim = new Map<string, NoteDto[]>();
  let noteCount = 0;

  function row(claimId: string) {
    rows ??= queueClaims(options.now(), options.timeZone);
    if (!rows.some(({ item }) => item.claim_id === claimId)) throw mockHttpError(404);
    // Every claim opens Paul Nader's sample; its dates come from his Dashboard row.
    const paul = rows[0];
    if (!paul) throw mockHttpError(404);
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

  function reflection(): ReflectionSummaryDto {
    const at = (minutesAgo: number) =>
      new Date(options.now().getTime() - minutesAgo * MINUTE).toISOString();
    switch (getMockScenario()) {
      case 'reflection-sent':
        return {
          status: 'sent',
          decision_locked: true,
          last_audit: { action: 'sent', at: at(120) },
        };
      case 'reflection-received':
        return {
          status: 'received',
          decision_locked: false,
          last_audit: { action: 'received', at: at(30) },
        };
      default:
        return { status: 'need_review', decision_locked: true, last_audit: null };
    }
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
        return toReflectionSummary(reflection());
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
    listDocuments: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        return claimDocuments(row(claimId).filed_at).map(toClaimDocument);
      }),
  };
}
