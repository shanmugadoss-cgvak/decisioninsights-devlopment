/**
 * The Dashboard rows shared by the queue and claims mocks (docs/04 §8), so a claim completed
 * on the claim page shows as completed on the Dashboard (M10b). Created once in mocks/index.ts;
 * a service made on its own (unit tests) gets its own store.
 * The rows are created at the first read, so "today" matches the first load.
 */
import { queueClaims, type MockQueueClaim } from './fixtures/provisional/queue';

export interface MockQueueStore {
  /** Every Dashboard row. */
  claims(): readonly MockQueueClaim[];
  /** Replaces one row; 'missing' when there is no row with that ID. */
  update(claimId: string, change: (claim: MockQueueClaim) => MockQueueClaim): 'ok' | 'missing';
}

export function createMockQueueStore(now: () => Date, timeZone: string): MockQueueStore {
  let rows: MockQueueClaim[] | null = null;
  const all = () => {
    rows ??= queueClaims(now(), timeZone);
    return rows;
  };
  return {
    claims: all,
    update(claimId, change) {
      const current = all();
      if (!current.some(({ item }) => item.claim_id === claimId)) return 'missing';
      rows = current.map((entry) => (entry.item.claim_id === claimId ? change(entry) : entry));
      return 'ok';
    },
  };
}
