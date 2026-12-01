import { createBrowserRouter, Navigate } from 'react-router';
import { routes } from '@/constants/routes';
import { RequireAdjudicator } from './RequireAdjudicator';

/**
 * Route table and guards (docs/04 §6). Routes are lazy-loaded so each screen is its own
 * chunk (DI-NFR-01). /claims/:claimId shows a temporary page until the claim file is built
 * (M5); /claims/:claimId/view arrives with it.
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
          Component: (await import('@/features/claim-file/pages/ClaimFilePlaceholderPage'))
            .ClaimFilePlaceholderPage,
        }),
      },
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
