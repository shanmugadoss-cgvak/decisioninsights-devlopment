import { createBrowserRouter, Navigate } from 'react-router';
import { config } from '@/config';
import { routes } from '@/constants/routes';
import { RequireAdjudicator } from './RequireAdjudicator';

/**
 * Route table and guards (docs/04 §6). Routes are lazy-loaded so each screen is its own
 * chunk (DI-NFR-01). /claims/:claimId/view (a previous week, read-only; DI-FR-HI-14) exists
 * only while the previous-week-view switch is on (Q15).
 */
export const routeObjects = [
  { path: routes.root, element: <Navigate to={routes.dashboard} replace /> },
  {
    path: routes.login,
    lazy: async () => ({
      Component: (await import('@/features/auth/pages/LoginPage')).LoginPage,
    }),
  },
  {
    path: routes.forbidden,
    lazy: async () => ({
      Component: (await import('@/features/auth/pages/ForbiddenPage')).ForbiddenPage,
    }),
  },
  {
    element: <RequireAdjudicator />,
    children: [
      {
        path: routes.dashboard,
        lazy: async () => ({
          Component: (await import('@/features/queue/pages/DashboardPage')).DashboardPage,
        }),
      },
      {
        path: routes.claimPattern,
        lazy: async () => ({
          Component: (await import('@/features/claim-file/pages/ClaimFilePage')).ClaimFilePage,
        }),
      },
      ...(config.previousWeekView
        ? [
            {
              path: routes.previousWeekPattern,
              lazy: async () => {
                const { ClaimFilePage } = await import('@/features/claim-file/pages/ClaimFilePage');
                return {
                  Component: function PreviousWeekPage() {
                    return <ClaimFilePage previousWeek />;
                  },
                };
              },
            },
          ]
        : []),
    ],
  },
  {
    path: '*',
    lazy: async () => ({
      Component: (await import('@/features/auth/pages/NotFoundPage')).NotFoundPage,
    }),
  },
];

export const router = createBrowserRouter(routeObjects);
