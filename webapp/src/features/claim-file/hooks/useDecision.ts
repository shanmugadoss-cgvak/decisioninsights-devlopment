import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type AppError } from '@/api';
import { queryKeys } from '@/constants/queryKeys';
import type { CompleteResult, DecisionDraft, IssueDraftEdit } from '@/types/models';

/** The autosave waits this long after the last change (DI-FR-DC-18). */
export const AUTOSAVE_MS = 800;

/** The decision draft (DI-FR-DC-*; PLACEHOLDER, G7). The server owns it and its version. */
export function useDecisionDraft(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claimDecision(claimId),
    queryFn: () => api.claims.getDecision(claimId),
  });
}

interface DecisionCallbacks {
  /** 409: the decision is locked or the issue was submitted elsewhere (N12). */
  readonly onConflict: () => void;
  /** Any other failure; the local edits stay. */
  readonly onFailed: (error: AppError) => void;
}

function isStatus(error: unknown, status: number): boolean {
  return typeof error === 'object' && error !== null && 'status' in error
    ? error.status === status
    : false;
}

/** The server's latest draft (a 412 means someone saved in between, N13). */
async function latestDraft(queryClient: QueryClient, claimId: string): Promise<DecisionDraft> {
  const key = queryKeys.claimDecision(claimId);
  await queryClient.invalidateQueries({ queryKey: key });
  return queryClient.query({ queryKey: key, queryFn: () => api.claims.getDecision(claimId) });
}

/**
 * Saves one issue with If-Match. On 412 it fetches the latest draft and applies the local
 * edit on top of it, once (N13). Writes of one claim run one after the other, so the
 * version each one sends is the newest.
 */
const queues = new Map<string, Promise<unknown>>();
function inTurn<T>(claimId: string, work: () => Promise<T>): Promise<T> {
  const previous = queues.get(claimId) ?? Promise.resolve();
  const next = previous.then(work, work);
  queues.set(
    claimId,
    next.catch(() => undefined),
  );
  return next;
}

async function saveWithReapply(
  queryClient: QueryClient,
  claimId: string,
  area: string,
  edit: IssueDraftEdit,
): Promise<DecisionDraft> {
  const key = queryKeys.claimDecision(claimId);
  const version =
    queryClient.getQueryData<DecisionDraft>(key)?.version ??
    (await latestDraft(queryClient, claimId)).version;
  try {
    return await api.claims.saveIssueDraft(claimId, area, edit, version);
  } catch (error) {
    if (!isStatus(error, 412)) throw error;
    const latest = await latestDraft(queryClient, claimId);
    return api.claims.saveIssueDraft(claimId, area, edit, latest.version);
  }
}

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Draft autosave of one issue (DI-FR-DC-18): 800 ms after the last change. A failed save
 * keeps the edit on screen and can be retried; `flush` saves at once (before Submit).
 */
export function useIssueAutosave(
  claimId: string,
  area: string,
  { onConflict, onFailed }: DecisionCallbacks,
) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AutosaveStatus>('idle');
  const pending = useRef<IssueDraftEdit | null>(null);
  const timer = useRef<number | null>(null);
  const running = useRef<Promise<boolean> | null>(null);
  const callbacks = useRef({ onConflict, onFailed });
  useEffect(() => {
    callbacks.current = { onConflict, onFailed };
  });

  const run = useCallback((): Promise<boolean> => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    const edit = pending.current;
    if (edit === null) return running.current ?? Promise.resolve(true);
    pending.current = null;
    setStatus('saving');
    const job = inTurn(claimId, () => saveWithReapply(queryClient, claimId, area, edit)).then(
      (draft) => {
        queryClient.setQueryData(queryKeys.claimDecision(claimId), draft);
        if (pending.current === null) setStatus('saved');
        return true;
      },
      (error: unknown) => {
        if (isStatus(error, 409)) {
          setStatus('idle');
          callbacks.current.onConflict();
          void queryClient.invalidateQueries({ queryKey: queryKeys.claimDecision(claimId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.claimReflection(claimId) });
          return false;
        }
        // Kept for Retry, unless a newer edit came in meanwhile.
        pending.current ??= edit;
        setStatus('error');
        callbacks.current.onFailed(error as AppError);
        return false;
      },
    );
    running.current = job;
    void job.finally(() => {
      if (running.current === job) running.current = null;
    });
    return job;
  }, [area, claimId, queryClient]);

  const schedule = useCallback(
    (edit: IssueDraftEdit) => {
      pending.current = edit;
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        void run();
      }, AUTOSAVE_MS);
    },
    [run],
  );

  /** Saves any waiting edit now and waits for it; false when it was not saved. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (running.current) {
      const ok = await running.current;
      if (!ok) return false;
    }
    return pending.current === null ? true : run();
  }, [run]);

  // A waiting edit is saved when the issue goes away (e.g. leaving the page).
  useEffect(
    () => () => {
      if (pending.current !== null) void run();
    },
    [run],
  );

  return { status, schedule, flush, retry: run };
}

/**
 * Submit one issue (DI-FR-DC-15): saves any waiting edit first, then submits with If-Match.
 * On 412 the edit is applied to the latest draft and Submit is tried once more (N13).
 */
export function useSubmitIssue(
  claimId: string,
  area: string,
  { onConflict, onFailed }: DecisionCallbacks,
) {
  const queryClient = useQueryClient();
  const key = queryKeys.claimDecision(claimId);
  return useMutation<
    DecisionDraft | null,
    AppError,
    { readonly flush: () => Promise<boolean>; readonly edit: IssueDraftEdit }
  >({
    mutationFn: async ({ flush, edit }) => {
      if (!(await flush())) return null;
      return inTurn(claimId, async () => {
        const version = queryClient.getQueryData<DecisionDraft>(key)?.version ?? '';
        try {
          return await api.claims.submitIssue(claimId, area, version);
        } catch (error) {
          if (!isStatus(error, 412)) throw error;
          const saved = await saveWithReapply(queryClient, claimId, area, edit);
          return api.claims.submitIssue(claimId, area, saved.version);
        }
      });
    },
    onSuccess: (draft) => {
      if (draft === null) return;
      queryClient.setQueryData(key, draft);
      // The Overview's decided count and the issue status come from the claim.
      void queryClient.invalidateQueries({ queryKey: queryKeys.claim(claimId), exact: true });
    },
    onError: (error) => {
      if (error.status === 409) {
        onConflict();
        void queryClient.invalidateQueries({ queryKey: key });
        void queryClient.invalidateQueries({ queryKey: queryKeys.claimReflection(claimId) });
        return;
      }
      onFailed(error);
    },
  });
}

/** Add to Reasoning (DI-FR-DC-11) and Accept Reasoning (DI-FR-DC-10): saved on the server. */
export function useReasoningAction<TInput>(
  claimId: string,
  action: (input: TInput) => Promise<DecisionDraft>,
  { onConflict, onFailed }: DecisionCallbacks,
) {
  const queryClient = useQueryClient();
  const key = queryKeys.claimDecision(claimId);
  return useMutation<DecisionDraft, AppError, TInput>({
    mutationFn: (input) => inTurn(claimId, () => action(input)),
    onSuccess: (draft) => {
      queryClient.setQueryData(key, draft);
    },
    onError: (error) => {
      if (error.status === 409) {
        onConflict();
        void queryClient.invalidateQueries({ queryKey: key });
        void queryClient.invalidateQueries({ queryKey: queryKeys.claimReflection(claimId) });
        return;
      }
      onFailed(error);
    },
  });
}

/**
 * Complete (DI-FR-CP-06; PLACEHOLDER, G8): one Idempotency-Key per confirmed attempt, kept for
 * a retry of that attempt, so a repeated request makes one determination (N15). Waits for any
 * draft write still in flight. On success the claim (read-only from now on), the decision,
 * the notes and the Dashboard are refreshed.
 */
export function useCompleteDecision(
  claimId: string,
  {
    onConflict,
    onFailed,
    onIncomplete,
  }: DecisionCallbacks & {
    /** 422: an issue is not submitted on the server; the draft is fetched again. */
    readonly onIncomplete: () => void;
  },
) {
  const queryClient = useQueryClient();
  const attemptKey = useRef<string | null>(null);
  return useMutation<CompleteResult, AppError, { readonly note: string }>({
    mutationFn: ({ note }) =>
      inTurn(claimId, () => {
        attemptKey.current ??= crypto.randomUUID();
        return api.claims.completeDecision(claimId, { note }, attemptKey.current);
      }),
    onSuccess: () => {
      attemptKey.current = null;
      void queryClient.invalidateQueries({ queryKey: queryKeys.claim(claimId), exact: true });
      void queryClient.invalidateQueries({ queryKey: queryKeys.claimDecision(claimId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.claimNotes(claimId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queue });
    },
    onError: (error) => {
      if (error.status === 409 || error.status === 422) {
        // The attempt is over: a new Complete gets a new key.
        attemptKey.current = null;
        void queryClient.invalidateQueries({ queryKey: queryKeys.claimDecision(claimId) });
        if (error.status === 422) {
          onIncomplete();
          return;
        }
        onConflict();
        void queryClient.invalidateQueries({ queryKey: queryKeys.claim(claimId), exact: true });
        void queryClient.invalidateQueries({ queryKey: queryKeys.claimReflection(claimId) });
        return;
      }
      onFailed(error);
    },
  });
}
