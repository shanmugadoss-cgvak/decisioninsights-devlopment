import type { ReflectionState } from '@/types/models';

/** A reflection state for unit tests: not yet reviewed, nothing sent, plus any overrides. */
export function reflectionOf(overrides: Partial<ReflectionState> = {}): ReflectionState {
  return {
    status: 'need_review',
    locked: true,
    lastAudit: null,
    maxRounds: 2,
    currentRound: 0,
    sentAt: null,
    deadlineAt: null,
    callWindowEndsAt: null,
    callBackBy: null,
    maxCallAttempts: 2,
    suggested: [],
    rounds: [],
    contactAttempts: [],
    howProceeded: null,
    responsesViewed: false,
    closeReason: null,
    ...overrides,
  };
}
