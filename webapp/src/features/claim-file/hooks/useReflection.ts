import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, type AppError } from '@/api';
import type { CallAnswer } from '@/api/claims';
import { queryKeys } from '@/constants/queryKeys';
import type { ReflectionState, RqQuestion } from '@/types/models';
import { reflectionPollMs } from '../reflection/reflectionRules';

/**
 * The reflection-question state, shared by the Decision section, the notice centre and the rail.
 * Checked every 30 s while the questions are out and once at the deadline (DI-FR-RQ-09, -17),
 * and again when the window regains focus (docs/04 §7.1).
 */
export function useReflection(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claimReflection(claimId),
    queryFn: () => api.claims.getReflection(claimId),
    refetchOnWindowFocus: true,
    refetchInterval: (query) => reflectionPollMs(query.state.data, Date.now()),
  });
}

interface Failure {
  readonly onFailed: (error: AppError) => void;
}

/**
 * A reflection action saved on the server. The screen changes once the server agrees (nothing
 * optimistic: each action moves the workflow); on failure nothing changes and a message shows.
 */
function useReflectionAction<TInput, TResult>(
  claimId: string,
  action: (input: TInput) => Promise<TResult>,
  apply: (state: ReflectionState, result: TResult, input: TInput) => ReflectionState,
  { onFailed }: Failure,
) {
  const queryClient = useQueryClient();
  const key = queryKeys.claimReflection(claimId);
  return useMutation<TResult, AppError, TInput>({
    mutationFn: action,
    onSuccess: (result, input) => {
      queryClient.setQueryData<ReflectionState>(key, (state) =>
        state ? apply(state, result, input) : state,
      );
    },
    onError: (error) => {
      onFailed(error);
    },
    // The server's copy wins, also after a refusal (409: the state moved on elsewhere).
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Add question (DI-FR-RQ-06): the server returns the new adjudicator question. */
export function useAddQuestion(claimId: string, failure: Failure) {
  return useReflectionAction<string, RqQuestion>(
    claimId,
    (text) => api.claims.addQuestion(claimId, text),
    (state, question) => ({
      ...state,
      status: 'need_review',
      suggested: [...state.suggested, question],
    }),
    failure,
  );
}

/** Remove an unsent adjudicator question (DI-FR-RQ-06). */
export function useRemoveQuestion(claimId: string, failure: Failure) {
  return useReflectionAction<string, string>(
    claimId,
    (questionId) => api.claims.removeQuestion(claimId, questionId).then(() => questionId),
    (state, questionId) => ({
      ...state,
      suggested: state.suggested.filter((question) => question.id !== questionId),
    }),
    failure,
  );
}

/** Send to Claimant (DI-FR-RQ-08): the server returns the new state (sent, deadline, locked). */
export function useSendQuestions(claimId: string, failure: Failure) {
  return useReflectionAction<readonly string[], ReflectionState>(
    claimId,
    (questionIds) => api.claims.sendQuestions(claimId, questionIds),
    (_state, next) => next,
    failure,
  );
}

/** Log attempt (DI-FR-RQ-11, -12): an unanswered call with the message left. */
export function useLogContactAttempt(claimId: string, failure: Failure) {
  return useReflectionAction<{ readonly note: string }, ReflectionState>(
    claimId,
    (input) => api.claims.logContactAttempt(claimId, input),
    (_state, next) => next,
    failure,
  );
}

/** Save Responses (DI-FR-RQ-14): the answers given on the call. */
export function useSaveCallAnswers(claimId: string, failure: Failure) {
  return useReflectionAction<readonly CallAnswer[], ReflectionState>(
    claimId,
    (answers) => api.claims.saveCallAnswers(claimId, answers),
    (_state, next) => next,
    failure,
  );
}

/** Skip Questions (DI-FR-RQ-16), after the confirmation. */
export function useProceedWithout(claimId: string, failure: Failure) {
  return useReflectionAction<undefined, ReflectionState>(
    claimId,
    () => api.claims.proceedWithout(claimId),
    (_state, next) => next,
    failure,
  );
}

/**
 * The claimant's answers were opened (DI-FR-RQ-20, Q13): NEW goes at once; if the server
 * refuses, the next check brings it back. No message: nothing the adjudicator did is lost.
 */
export function useMarkResponsesViewed(claimId: string) {
  const queryClient = useQueryClient();
  const key = queryKeys.claimReflection(claimId);
  return useMutation<undefined, AppError, undefined>({
    mutationFn: () => api.claims.markResponsesViewed(claimId).then(() => undefined),
    onMutate: async () => {
      // A check already on its way must not bring NEW back.
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<ReflectionState>(key, (state) =>
        state ? { ...state, responsesViewed: true } : state,
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** The time now, refreshed every `intervalMs` while `enabled` (countdowns). */
export function useNow(intervalMs: number, enabled = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [intervalMs, enabled]);
  return now;
}
