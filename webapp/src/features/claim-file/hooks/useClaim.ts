import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type AppError, type ResolveFlagInput } from '@/api';
import { queryKeys } from '@/constants/queryKeys';
import type { Flag, HistoryFilters, Note } from '@/types/models';

/** The claim file. Refetched on window focus (docs/04 §7.1). */
export function useClaimFile(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claim(claimId),
    queryFn: () => api.claims.get(claimId),
    refetchOnWindowFocus: true,
  });
}

/**
 * The reflection-question state the notice centre and the Overview read. The full polling
 * rules (every 30 s while sent, at countdown zero) arrive with the workflow at M9.
 */
export function useReflectionSummary(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claimReflection(claimId),
    queryFn: () => api.claims.getReflection(claimId),
    refetchOnWindowFocus: true,
  });
}

export function useClaimFlags(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claimFlags(claimId),
    queryFn: () => api.claims.listFlags(claimId),
  });
}

interface ResolveVariables extends ResolveFlagInput {
  readonly flagId: string;
  /** Shown at once; the server's saved copy replaces it. */
  readonly optimistic: Flag;
}

/**
 * Resolve a flag (DI-FR-OV-10): shown at once, undone if the server refuses, then the list
 * is refreshed (docs/04 §7.1 — optimistic with rollback).
 */
export function useResolveFlag(
  claimId: string,
  { onFailed }: { readonly onFailed: (error: AppError) => void },
) {
  const queryClient = useQueryClient();
  const key = queryKeys.claimFlags(claimId);
  return useMutation<Flag, AppError, ResolveVariables, { previous: Flag[] | undefined }>({
    mutationFn: ({ flagId, outcome, note }) =>
      api.claims.resolveFlag(claimId, flagId, { outcome, ...(note ? { note } : {}) }),
    onMutate: async ({ flagId, optimistic }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Flag[]>(key);
      queryClient.setQueryData<Flag[]>(key, (flags) =>
        flags?.map((flag) => (flag.id === flagId ? optimistic : flag)),
      );
      return { previous };
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<Flag[]>(key, (flags) =>
        flags?.map((flag) => (flag.id === saved.id ? saved : flag)),
      );
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(key, context?.previous);
      onFailed(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** The conversation, loaded when the Conversation tab first opens (docs/04 §7.1: on demand). */
export function useConversation(claimId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.claimConversation(claimId),
    queryFn: () => api.claims.getConversation(claimId),
    enabled,
  });
}

/** One issue's analysis (PLACEHOLDER, G6); loaded when its Analysis tab first opens. */
export function useIssueAnalysis(claimId: string, area: string) {
  return useQuery({
    queryKey: queryKeys.issueAnalysis(claimId, area),
    queryFn: () => api.claims.getAnalysis(claimId, area),
  });
}

/**
 * The claimant's previous weeks for the current filters (DI-FR-HI-16), loaded while the drawer
 * is open; the last list stays on screen while the next one loads.
 */
export function useClaimantHistory(
  claimantId: string | undefined,
  filters: HistoryFilters,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.claimantHistory(claimantId ?? '', filters),
    queryFn: () => api.claims.getHistory(claimantId ?? '', filters),
    enabled: enabled && claimantId !== undefined,
    placeholderData: (previous) => previous,
  });
}

/** The claim's documents; loaded with the page for the Documents tab count. */
export function useClaimDocuments(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claimDocuments(claimId),
    queryFn: () => api.claims.listDocuments(claimId),
  });
}

/** The claim's notes, newest first. */
export function useClaimNotes(claimId: string) {
  return useQuery({
    queryKey: queryKeys.claimNotes(claimId),
    queryFn: () => api.claims.listNotes(claimId),
  });
}

/**
 * Save a note (DI-FR-EL-12): shown at once at the top, undone if the server refuses, then
 * the list is refreshed (docs/04 §7.1 — optimistic with rollback).
 */
export function useAddNote(
  claimId: string,
  {
    author,
    onFailed,
  }: {
    /** Shown on the note until the server's copy arrives. */
    readonly author: { readonly name: string; readonly initials: string };
    readonly onFailed: (error: AppError) => void;
  },
) {
  const queryClient = useQueryClient();
  const key = queryKeys.claimNotes(claimId);
  return useMutation<
    Note,
    AppError,
    { readonly tag: string; readonly text: string },
    { previous: Note[] | undefined }
  >({
    mutationFn: ({ tag, text }) => api.claims.addNote(claimId, { tag, text }),
    onMutate: async ({ tag, text }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Note[]>(key);
      const optimistic: Note = {
        id: `pending-${String(Date.now())}`,
        tag,
        text,
        authorName: author.name,
        authorInitials: author.initials,
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<Note[]>(key, (notes) => [optimistic, ...(notes ?? [])]);
      return { previous };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(key, context?.previous);
      onFailed(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
