/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

/**
 * Security headers from docs/04-technical-architecture.md §10.2.
 * In production these are set by the approved static host (FedRAMP SC-7),
 * not by Vite. They are applied to `vite preview` only, so local builds and
 * E2E tests run under the same policy. HSTS is omitted because preview runs on HTTP.
 * The IdP origin (frame-src, connect-src) is added when OIDC sign-in arrives (MVP).
 */
function securityHeaders(apiOrigin: string): Record<string, string> {
  const connectSrc = ["'self'", apiOrigin].filter(Boolean).join(' ');
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      // The self-hosted pdf.js worker of the document viewer (DI-FR-DV-02).
      "worker-src 'self' blob:",
      `connect-src ${connectSrc}`,
      "img-src 'self' blob: data:",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiOrigin = env.VITE_API_BASE_URL ? new URL(env.VITE_API_BASE_URL).origin : '';

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      sourcemap: false,
      // Never inline assets as data: URIs. The documented CSP has no font-src, so
      // inlined font subsets would be blocked by default-src 'self' (docs/04 §10.2).
      assetsInlineLimit: 0,
    },
    preview: {
      port: 4173,
      strictPort: true,
      headers: securityHeaders(apiOrigin),
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
      env: {
        VITE_APP_ENV: 'development',
        VITE_API_BASE_URL: 'https://api.test.example',
        VITE_AGENCY_TIME_ZONE: 'America/New_York',
      },
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'lcov'],
        // docs/09 §1: ≥ 80% line coverage on features/ and api/ (DI-NFR-13).
        include: ['src/features/**/*.{ts,tsx}', 'src/api/**/*.{ts,tsx}'],
        exclude: ['**/*.test.{ts,tsx}'],
        thresholds: { lines: 80 },
      },
    },
  };
});
