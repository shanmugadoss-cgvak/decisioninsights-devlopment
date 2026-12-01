/** Route paths (docs/04 §6). Claim IDs are opaque; no personal data in any path. */
export const routes = {
  root: '/',
  login: '/login',
  dashboard: '/dashboard',
  forbidden: '/forbidden',
  claimPattern: '/claims/:claimId',
  claim: (claimId: string) => `/claims/${encodeURIComponent(claimId)}`,
  /** A previous week, read-only (DI-FR-HI-14; behind the previous-week-view switch). */
  previousWeekPattern: '/claims/:claimId/view',
  previousWeek: (claimId: string) => `/claims/${encodeURIComponent(claimId)}/view`,
} as const;
