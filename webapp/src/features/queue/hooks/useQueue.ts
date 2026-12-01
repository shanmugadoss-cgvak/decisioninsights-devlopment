import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type AppError, type QueueQuery } from '@/api';
import { QUEUE_REFRESH_MS } from '@/app/queryClient';
import { queryKeys } from '@/constants/queryKeys';
import type { QueuePage } from '@/types/models';

/** Summary cards: refreshed every 60 s and when the window regains focus (docs/04 §7.1). */
export function useQueueSummary() {
  return useQuery({
    queryKey: queryKeys.queueSummary,
    queryFn: () => api.queue.getSummary(),
    refetchInterval: QUEUE_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

/** One page of claims. The previous page stays on screen while the next loads (DI-FR-DB-12). */
export function useQueueList(query: QueueQuery) {
  return useQuery({
    queryKey: queryKeys.queueList(query),
    queryFn: () => api.queue.list(query),
    placeholderData: keepPreviousData,
    refetchInterval: QUEUE_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

interface PinVariables {
  readonly claimId: string;
  readonly pinned: boolean;
}

/**
 * Pin / unpin a claim (DI-FR-DB-09): shown at once, undone if the server refuses, then the
 * lists are refreshed so the Pinned tab and counts are exact (docs/04 §7.1).
 */
export function usePinClaim({ onFailed }: { readonly onFailed: (error: AppError) => void }) {
  const queryClient = useQueryClient();
  return useMutation<undefined, AppError, PinVariables, { previous: [unknown, unknown][] }>({
    mutationFn: ({ claimId, pinned }) =>
      (pinned ? api.queue.pin(claimId) : api.queue.unpin(claimId)).then(() => undefined),
    onMutate: async ({ claimId, pinned }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.queueLists });
      const previous = queryClient.getQueriesData<QueuePage>({ queryKey: queryKeys.queueLists });
      queryClient.setQueriesData<QueuePage>({ queryKey: queryKeys.queueLists }, (page) => {
        if (!page?.rows.some((row) => row.claimId === claimId)) return page;
        return {
          ...page,
          rows: page.rows.map((row) => (row.claimId === claimId ? { ...row, pinned } : row)),
          counts: { ...page.counts, pinned: Math.max(0, page.counts.pinned + (pinned ? 1 : -1)) },
        };
      });
      return { previous };
    },
    onError: (error, _variables, context) => {
      for (const [key, data] of context?.previous ?? []) {
        queryClient.setQueryData(key as readonly unknown[], data);
      }
      onFailed(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.queueLists }),
  });
}

/**
 * The claim Claim Adjudication opens: until NHES answers Q1, the first not-completed claim,
 * due soonest (A10). Uses only the documented GET /queue parameters.
 */
export async function findNextClaimId(): Promise<string | null> {
  const [inProgress, fresh] = await Promise.all(
    (['in_progress', 'new'] as const).map((tab) =>
      api.queue.list({ tab, sort: { key: 'due', direction: 'asc' }, page: 1, pageSize: 1 }),
    ),
  );
  const candidates = [inProgress?.rows[0], fresh?.rows[0]].filter((row) => row !== undefined);
  candidates.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  return candidates[0]?.claimId ?? null;
}
