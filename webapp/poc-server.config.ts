import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

/**
 * Serves the approved prototype (../poc-reference) unchanged for side-by-side comparison
 * and E2E parity screenshots. The cache lives in webapp/node_modules so nothing is ever
 * written into poc-reference/ (CLAUDE.md: never modify the prototype).
 */
export default defineConfig({
  root: fileURLToPath(new URL('../poc-reference', import.meta.url)),
  cacheDir: fileURLToPath(new URL('./node_modules/.vite-poc', import.meta.url)),
  server: { port: 4174, strictPort: true },
});
