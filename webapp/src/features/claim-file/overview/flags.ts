import type { Flag, FlagSeverity } from '@/types/models';

const SEVERITY_RANK: Record<FlagSeverity, number> = { high: 0, medium: 1, low: 2 };

export function isDone(flag: Flag): boolean {
  return flag.state !== 'open';
}

/**
 * Attention Required order (DI-FR-OV-07; prototype-new.js 1314): open flags first, then
 * High → Medium → Low, then the server's order.
 */
export function sortFlags(flags: readonly Flag[]): Flag[] {
  return flags
    .map((flag, index) => ({ flag, index }))
    .sort(
      (a, b) =>
        Number(isDone(a.flag)) - Number(isDone(b.flag)) ||
        SEVERITY_RANK[a.flag.severity] - SEVERITY_RANK[b.flag.severity] ||
        a.index - b.index,
    )
    .map(({ flag }) => flag);
}

export function flagCounts(flags: readonly Flag[]) {
  return {
    open: flags.filter((flag) => flag.state === 'open').length,
    resolved: flags.filter((flag) => flag.state === 'resolved').length,
    none: flags.filter((flag) => flag.state === 'no_resolution_needed').length,
  };
}
