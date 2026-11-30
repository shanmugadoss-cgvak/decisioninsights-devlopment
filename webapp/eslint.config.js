import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Coding standards: docs/08-coding-standards.md §1, §4, §8, §11, §13 (DecisionInsights).
export default defineConfig([
  globalIgnores(['dist', '.vite', 'coverage', 'playwright-report', 'test-results', 'blob-report']),

  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },

  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat['recommended-latest'],
      jsxA11y.flatConfigs.strict,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // docs/08 §1: no `any`; no non-null assertions on API data.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      // FedRAMP SI-10: AI, claimant and adjudicator text is rendered as text only.
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            'Render text as text (FedRAMP SI-10, docs/08 §8). HTML injection is not allowed.',
        },
      ],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      // No PII or tokens in logs (FedRAMP SC-28, AU-3).
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // Scrollable regions must be focusable for keyboard scrolling (axe scrollable-region-focusable).
      'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['tabpanel', 'region'], tags: [] }],
      // Tables laid out with CSS grid keep their semantics only with explicit roles
      // (Dashboard queue, docs/03 §4), so these roles are allowed although they repeat the element.
      'jsx-a11y/no-redundant-roles': [
        'error',
        {
          nav: ['navigation'],
          table: ['table'],
          thead: ['rowgroup'],
          tbody: ['rowgroup'],
          tr: ['row'],
          th: ['columnheader', 'rowheader'],
          td: ['cell'],
        },
      ],
      'jsx-a11y/no-interactive-element-to-noninteractive-role': [
        'error',
        { tr: ['none', 'presentation'], canvas: ['img'], td: ['cell'] },
      ],
    },
  },

  {
    // Architecture boundaries (docs/08 §3, §6): only api/ talks to the network, and the
    // mock layer is wired in by main.tsx only (never imported by application code).
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/api/**',
      'src/mocks/**',
      'src/main.tsx',
      'src/**/*.test.{ts,tsx}',
      'src/test/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'axios', message: 'Call the network through @/api only (docs/08 §6).' },
            { name: 'msw', message: 'MSW is for tests only.' },
          ],
          patterns: [
            {
              group: ['@/mocks', '@/mocks/*', '**/mocks/**'],
              message: 'Application code never imports mocks (docs/08 §3).',
            },
          ],
        },
      ],
    },
  },

  {
    files: ['src/api/**/*.ts'],
    ignores: ['src/api/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/mocks', '@/mocks/*', '**/mocks/**'],
              message: 'The API layer never depends on mocks (docs/04 §8).',
            },
          ],
        },
      ],
    },
  },

  {
    // Node-side config, scripts and end-to-end tests.
    files: ['*.config.ts', 'e2e/**/*.ts', 'scripts/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
]);
