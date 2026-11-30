import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/index.css';
// Validates the VITE_ settings at start-up; an invalid configuration stops the app here.
import '@/config';
import '@/i18n';
import { App } from '@/app/App';

/**
 * Entry point. The mock layer is wired here in M2, for development and test builds
 * only, so that production bundles never contain it (FedRAMP CM-7, docs/04 §8).
 */
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
