import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import '@/i18n';
import { installServices, resetServices } from '@/api';
import { clearAccessToken } from '@/api/token';
import { AuthProvider } from '@/app/auth/AuthContext';
import { registerDemoAccounts } from '@/app/devTools';
import { createMockServices, DemoAccounts, type MockScenario } from '@/mocks';
import { routeObjects } from '@/navigation/router';

export interface RenderAppOptions {
  readonly scenario?: MockScenario;
  /** Show the Demo accounts panel (development + mocked sign-in). Default true. */
  readonly demoAccounts?: boolean;
}

/** Renders the whole app on the mock layer (no delay) at the given path. */
export function renderApp(path: string, options: RenderAppOptions = {}) {
  resetServices();
  clearAccessToken();
  installServices(
    createMockServices({ resources: ['auth'], scenario: options.scenario ?? '', latencyMs: 0 }),
  );
  registerDemoAccounts(
    options.demoAccounts === false ? null : (props) => <DemoAccounts {...props} />,
  );
  const router = createMemoryRouter(routeObjects, { initialEntries: [path] });
  const view = render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return { ...view, router };
}
