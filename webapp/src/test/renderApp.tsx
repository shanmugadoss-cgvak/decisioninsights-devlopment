import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import '@/i18n';
import { installServices, resetServices } from '@/api';
import { clearAccessToken } from '@/api/token';
import { AuthProvider } from '@/app/auth/AuthContext';
import { createMockServices, type MockScenario } from '@/mocks';
import { routeObjects } from '@/navigation/router';

export interface RenderAppOptions {
  readonly scenario?: MockScenario;
}

/** Renders the whole app on the mock layer (no delay) at the given path. */
export function renderApp(path: string, options: RenderAppOptions = {}) {
  resetServices();
  clearAccessToken();
  installServices(
    createMockServices({ resources: ['auth'], scenario: options.scenario ?? '', latencyMs: 0 }),
  );
  const router = createMemoryRouter(routeObjects, { initialEntries: [path] });
  const view = render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return { ...view, router };
}
