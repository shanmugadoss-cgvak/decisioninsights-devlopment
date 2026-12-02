import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end, accessibility and (from M1) visual parity tests — docs/09 §1, §5, §6, §12.
 * Runs against the production build served by `vite preview`, which applies the
 * security headers from docs/04 §10.2.
 *
 * Desktop only (DI-UI-08, DI-NFR-05): the design width is 1440 px. Only Chromium is
 * installed for now; Firefox and WebKit join the browser matrix at M11 (docs/09 §11.4).
 */
const isCI = Boolean(process.env.CI);
const desktop = { viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['html', { open: 'never' }], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], ...desktop } }],
  webServer: [
    {
      command: 'npm run build && npm run preview',
      url: 'http://localhost:4173',
      reuseExistingServer: !isCI,
      timeout: 180_000,
      env: {
        VITE_APP_ENV: 'development',
        VITE_AGENCY_TIME_ZONE: 'America/New_York',
        VITE_API_MODE: 'mock',
        VITE_MOCK_LATENCY_MS: '50',
        // The fictional claimant answers 3 s after Send, so the reply path runs quickly (M9a).
        VITE_MOCK_REFLECTION_REPLY_MS: '3000',
      },
    },
    {
      // The approved prototype, served unchanged, for side-by-side visual comparison.
      command: 'node node_modules/vite/bin/vite.js --config poc-server.config.ts',
      url: 'http://localhost:4174/pages/claim-file-process-new.html',
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
  ],
});
