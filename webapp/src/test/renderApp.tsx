import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import '@/i18n';
import { installServices, resetServices } from '@/api';
import { clearAccessToken } from '@/api/token';
import { AppProviders } from '@/app/AppProviders';
import { createQueryClient } from '@/app/queryClient';
import { createMockServices, setMockScenario, type MockScenario } from '@/mocks';
import { routeObjects } from '@/navigation/router';

export interface RenderAppOptions {
  readonly scenario?: MockScenario;
  /** The mock clock (default: the real time). */
  readonly now?: () => Date;
  /** Simulated network delay (default 0), to see loading states. */
  readonly latencyMs?: number;
  /** How long after Send to Claimant the mock claimant answers (default: never). */
  readonly reflectionReplyMs?: number;
}

/** Renders the whole app on the mock layer (no delay) at the given path. */
export function renderApp(path: string, options: RenderAppOptions = {}) {
  resetServices();
  clearAccessToken();
  installServices(
    createMockServices({
      resources: ['auth', 'queue', 'claims'],
      scenario: '',
      latencyMs: options.latencyMs ?? 0,
      ...(options.now ? { now: options.now } : {}),
      ...(options.reflectionReplyMs ? { reflectionReplyMs: options.reflectionReplyMs } : {}),
    }),
  );
  setMockScenario(options.scenario ?? '');
  const queryClient = createQueryClient();
  const router = createMemoryRouter(routeObjects, { initialEntries: [path] });
  const view = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, router, queryClient };
}
