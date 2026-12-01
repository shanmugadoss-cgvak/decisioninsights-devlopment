// Fails when the built bundle contains the mock layer (FedRAMP CM-7, docs/09 §12.1
// "Production build check: no mocks/, devtools or test controls"). The mock layer carries
// this marker, so it can be detected in the output. Development-only controls added later
// must carry a marker listed here too.
// Usage: build with VITE_APP_ENV=uat or production, then `npm run check:no-mocks`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MARKERS = ['decisioninsights-mock-layer'];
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
