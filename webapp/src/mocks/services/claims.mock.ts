/**
 * Mock claim file "server" (docs/04 §8, docs/06 §4.3). Every claim ID on the Dashboard opens
 * Paul Nader's sample (project owner decision, 1 Dec 2026); an unknown ID answers 404.
 * Flag resolutions are kept in memory for the session; a second resolve answers 409.
 *
 * The reflection step is kept per claim and moves on like the server's (docs/03 §9;
 * docs/06 §4.5): need_review → sent → received (the fictional claimant answers
 * `reflectionReplyMs` after sending) or closed (the 48-hour deadline passes); or proceeded.
 * The state moves on when it is read, so a test clock drives it.
 */
import type { ClaimsService } from '@/api/claims';
import { toAddQuestionBody, toNoteBody, toResolveBody, toSendBody } from '@/api/claims';
import {
  toClaimDocument,
  toClaimFile,
  toClaimantHistory,
  toFlag,
  toIssueAnalysis,
  toNote,
  toReflectionState,
  toRqQuestion,
  toTurn,
} from '@/api/mappers/claims';
import type { FlagDto, NoteDto, ReflectionStateDto, RqQuestionDto } from '@/types/api/claims';
import { demoAccounts } from '../fixtures/provisional/auth';
import { TZDate } from '@date-fns/tz';
import { issueAnalysis } from '../fixtures/placeholder/analysis';
import { sampleDocumentFile } from '../fixtures/placeholder/documentFiles';
import { claimantHistory, historyWeekOf } from '../fixtures/placeholder/history';
import { conversation } from '../fixtures/placeholder/conversation';
import { claimFile, claimFlags } from '../fixtures/provisional/claim-file';
import { answered, reflectionState, RESPONSE_WINDOW_MS } from '../fixtures/provisional/reflection';
import { claimDocuments } from '../fixtures/provisional/documents';
import { queueClaims } from '../fixtures/provisional/queue';
import { getMockScenario } from '../scenario';
import { mockHttpError, simulate, type MockOptions } from '../simulate';

export interface MockClaimsOptions extends MockOptions {
  readonly timeZone: string;
}

const DAY = 24 * 60 * 60 * 1000;
/** Statuses in which the step is still open (nothing sent, no decision on it yet). */
const OPEN_STATUSES: readonly ReflectionStateDto['status'][] = ['need_review', 'no_questions'];

interface MockReflection {
  state: ReflectionStateDto;
  /** When the fictional claimant answers (ms since epoch); null: no answer is coming. */
  replyAt: number | null;
}
/** The sample claimant (claim-file.ts). */
const PAUL_CLAIMANT_ID = 'cl-4821';

export function createMockClaimsService(options: MockClaimsOptions): ClaimsService {
  // Created at the first call, so "today" matches the Dashboard's mock claims.
  let rows: ReturnType<typeof queueClaims> | null = null;
  const flagsByClaim = new Map<string, FlagDto[]>();
  const notesByClaim = new Map<string, NoteDto[]>();
  const reflectionByClaim = new Map<string, MockReflection>();
  let noteCount = 0;
  let questionCount = 0;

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

  /** The claim's reflection record, moved on to "now" (reply received or deadline passed). */
  function reflection(claimId: string): MockReflection {
    let record = reflectionByClaim.get(claimId);
    if (!record) {
      record = { state: reflectionState(getMockScenario(), options.now()), replyAt: null };
      reflectionByClaim.set(claimId, record);
    }
    const { state } = record;
    if (state.status === 'sent') {
      const now = options.now().getTime();
      const deadline = state.deadline_at === null ? Infinity : Date.parse(state.deadline_at);
      if (record.replyAt !== null && now >= record.replyAt && record.replyAt < deadline) {
        const at = new Date(record.replyAt).toISOString();
        const last = state.rounds.length - 1;
        record.state = {
          ...state,
          status: 'received',
          decision_locked: false,
          last_audit: { action: 'received', at },
          rounds: state.rounds.map((round, index) =>
            index === last
              ? {
                  ...round,
                  questions: round.questions.map((item) => answered(item, at, 'claimant')),
                }
              : round,
          ),
          how_proceeded: 'sent_to_claimant',
          responses_viewed: false,
        };
      } else if (now >= deadline) {
        // The server closes the request on its own; the browser never decides (DI-FR-RQ-17).
        record.state = {
          ...state,
          status: 'closed',
          decision_locked: false,
          last_audit: { action: 'closed_deadline', at: new Date(deadline).toISOString() },
          how_proceeded: 'no_reply',
          close_reason: 'deadline',
        };
      }
    }
    return record;
  }

  /** A reflection write: fails with reflection-save-fails; 409 unless the step is still open. */
  function openReflection(claimId: string): MockReflection {
    failIfScenario();
    if (getMockScenario() === 'reflection-save-fails') throw mockHttpError(500);
    row(claimId);
    const record = reflection(claimId);
    if (!OPEN_STATUSES.includes(record.state.status)) throw mockHttpError(409);
    return record;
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
        if (getMockScenario() === 'reflection-error') throw mockHttpError(500);
        row(claimId);
        return toReflectionState(reflection(claimId).state);
      }),
    addQuestion: (claimId, text) =>
      simulate(options, () => {
        const body = toAddQuestionBody(text);
        const record = openReflection(claimId);
        questionCount += 1;
        const added: RqQuestionDto = {
          id: `rq-added-${String(questionCount)}`,
          text: body.text,
          origin: 'adjudicator',
          follow_up: false,
          state: 'suggested',
          answer: null,
        };
        record.state = {
          ...record.state,
          status: 'need_review',
          suggested: [...record.state.suggested, added],
        };
        return toRqQuestion(added);
      }),
    removeQuestion: (claimId, questionId) =>
      simulate(options, () => {
        const record = openReflection(claimId);
        const target = record.state.suggested.find((item) => item.id === questionId);
        if (!target) throw mockHttpError(404);
        // Only an unsent question the adjudicator added can be removed (DI-FR-RQ-06).
        if (target.origin !== 'adjudicator') throw mockHttpError(409);
        const suggested = record.state.suggested.filter((item) => item.id !== questionId);
        record.state = {
          ...record.state,
          status:
            suggested.length === 0 && record.state.rounds.length === 0
              ? 'no_questions'
              : 'need_review',
          suggested,
        };
      }),
    sendQuestions: (claimId, questionIds) =>
      simulate(options, () => {
        const body = toSendBody(questionIds);
        const record = openReflection(claimId);
        const { state } = record;
        if (state.current_round >= state.max_rounds) throw mockHttpError(409);
        const picked = state.suggested.filter((item) => body.question_ids.includes(item.id));
        if (picked.length !== body.question_ids.length) throw mockHttpError(422);
        const now = options.now();
        const sentAt = now.toISOString();
        const round = state.current_round + 1;
        record.state = {
          ...state,
          status: 'sent',
          decision_locked: true,
          last_audit: { action: 'sent', at: sentAt },
          current_round: round,
          sent_at: sentAt,
          deadline_at: new Date(now.getTime() + RESPONSE_WINDOW_MS).toISOString(),
          suggested: state.suggested.filter((item) => !body.question_ids.includes(item.id)),
          rounds: [
            ...state.rounds,
            {
              round,
              channel: 'portal',
              sent_at: sentAt,
              questions: picked.map((item) => ({ ...item, state: 'sent' as const })),
            },
          ],
        };
        const replyMs = options.reflectionReplyMs ?? 0;
        record.replyAt = replyMs > 0 ? now.getTime() + replyMs : null;
        return toReflectionState(record.state);
      }),
    proceedWithout: (claimId) =>
      simulate(options, () => {
        const record = openReflection(claimId);
        record.state = {
          ...record.state,
          status: 'proceeded',
          decision_locked: false,
          last_audit: { action: 'proceeded', at: options.now().toISOString() },
          how_proceeded: 'skipped',
        };
        return toReflectionState(record.state);
      }),
    markResponsesViewed: (claimId) =>
      simulate(options, () => {
        failIfScenario();
        row(claimId);
        const record = reflection(claimId);
        record.state = { ...record.state, responses_viewed: true };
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
