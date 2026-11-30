// Pre-commit checks (docs/08 §11), run sequentially from the Husky hook.
//
// Each task runs once over the project instead of receiving the list of staged files:
// on Windows, lint-staged passes long file lists through cmd.exe, which hung the hook.
// The checks are fast enough to run in full, and they cover every staged file.
export default {
  '*.{ts,tsx,js,mjs}': () => ['eslint . --max-warnings=0', 'tsc -b', 'vitest run'],
  '*.{ts,tsx,js,mjs,json,css,md,html}': () => 'prettier --check .',
};
