import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/index.css';
// Validates the VITE_ settings at start-up; an invalid configuration stops the app here.
import { config } from '@/config';
import { isMockedResource } from '@/config/env';
import { API_RESOURCES } from '@/constants/api';
import '@/i18n';
import { installServices } from '@/api';
import { App } from '@/app/App';
import { registerDemoAccounts } from '@/app/devTools';

/**
 * Wires the mock layer when this build uses mocks. The condition reads VITE_ values directly
 * so Vite replaces them with constants at build time: in a production build
 * (VITE_API_MODE=real, no mock resources) the condition is false and the mock module, with
 * the Demo accounts panel, is removed from the bundle (FedRAMP CM-7; check:no-mocks).
 */
async function installMocksIfEnabled(): Promise<void> {
  if (import.meta.env.VITE_API_MODE === 'real' && !import.meta.env.VITE_API_MOCK_RESOURCES) return;
  const resources = API_RESOURCES.filter((resource) => isMockedResource(config, resource));
  if (resources.length === 0) return;
  const { createMockServices, DemoAccounts } = await import('@/mocks');
  installServices(
    createMockServices({
      resources,
      scenario: config.mockScenario,
      latencyMs: config.mockLatencyMs,
    }),
  );
  // Demo accounts only fill credentials the mocked sign-in accepts (DI-FR-LG-08).
  if (resources.includes('auth')) registerDemoAccounts((props) => <DemoAccounts {...props} />);
}

async function bootstrap(): Promise<void> {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root not found.');
  }
  await installMocksIfEnabled();
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
