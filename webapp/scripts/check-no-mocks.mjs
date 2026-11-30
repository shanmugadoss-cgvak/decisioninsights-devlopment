// Fails when the built bundle contains the mock layer or a development-only control
// (FedRAMP CM-7, docs/09 §12.1 "Production build check: no mocks/, Demo accounts,
// devtools or test controls"). The mock layer (M2) and the Demo accounts panel (M3)
// each carry one of these markers, so they can be detected in the output.
// Usage: build with VITE_APP_ENV=uat or production, then `npm run check:no-mocks`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MARKERS = ['decisioninsights-mock-layer', 'decisioninsights-dev-demo-accounts'];
const root = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

if (!existsSync(root)) {
  console.error('No dist/ folder: run a production build first.');
  process.exit(1);
}

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const offending = files(root).filter((path) => {
  if (!/\.(js|html|css)$/.test(path)) return false;
  const text = readFileSync(path, 'utf8');
  return MARKERS.some((marker) => text.includes(marker));
});

if (offending.length > 0) {
  console.error(
    `Mock layer or development-only control found in the build:\n${offending.join('\n')}`,
  );
  process.exit(1);
}
console.log('OK: the build contains no mock layer and no development-only controls.');
