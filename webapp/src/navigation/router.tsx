import { createBrowserRouter } from 'react-router';
import { SetupStatusPage } from '@/app/SetupStatusPage';

/**
 * Route table and guards (docs/04-technical-architecture.md §6).
 *
 * Milestone M0 has a single placeholder route. The documented routes
 * (/login, /dashboard, /claims/:claimId, /claims/:claimId/view, /forbidden)
 * are added, lazy-loaded and guarded from M3 onwards.
 */
export const router = createBrowserRouter([
  {
    path: '*',
    element: <SetupStatusPage />,
  },
]);
