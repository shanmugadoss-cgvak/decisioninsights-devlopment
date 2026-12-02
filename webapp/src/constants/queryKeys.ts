import type { QueueQuery } from '@/api/queue';
import type { HistoryFilters } from '@/types/models';

/** TanStack Query keys (docs/04 §7.1). Every key for a resource starts with its name. */
export const queryKeys = {
  queue: ['queue'] as const,
  queueSummary: ['queue', 'summary'] as const,
  queueLists: ['queue', 'list'] as const,
  queueList: (query: QueueQuery) => ['queue', 'list', query] as const,
  claim: (claimId: string) => ['claim', claimId] as const,
  claimReflection: (claimId: string) => ['claim', claimId, 'reflection'] as const,
  claimFlags: (claimId: string) => ['claim', claimId, 'flags'] as const,
  claimConversation: (claimId: string) => ['claim', claimId, 'conversation'] as const,
  claimDocuments: (claimId: string) => ['claim', claimId, 'documents'] as const,
  claimNotes: (claimId: string) => ['claim', claimId, 'notes'] as const,
  claimDecision: (claimId: string) => ['claim', claimId, 'decision'] as const,
  /** A document's file while the viewer is open (not kept afterwards). */
  documentContent: (claimId: string, documentId: string) =>
    ['claim', claimId, 'document', documentId] as const,
  /** Claimant history for one set of filters (the claimant ID stays in memory, never a URL). */
  claimantHistory: (claimantId: string, filters: HistoryFilters) =>
    ['claimant', claimantId, 'history', filters] as const,
  issueAnalysis: (claimId: string, area: string) => ['claim', claimId, 'analysis', area] as const,
};
