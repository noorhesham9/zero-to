import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

const reactPlugins = {
  react,
  'react-hooks': reactHooks,
  'react-refresh': reactRefresh,
}

const reactRules = {
  ...react.configs.recommended.rules,
  ...react.configs['jsx-runtime'].rules,
  ...reactHooks.configs.recommended.rules,
  'react/jsx-no-target-blank': 'off',
  'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
}

// typescript-eslint "recommended" (syntax-aware, parsed by @typescript-eslint/parser),
// scoped to TypeScript files only so JavaScript keeps the core parser.
const tsRecommended = tseslint.configs.recommended.map((config) => ({
  ...config,
  files: ['**/*.{ts,tsx,mts,cts}'],
}))

export default [
  { ignores: ['dist', 'dist-diagnostics', 'test-results', 'playwright-report', 'reports', 'coverage'] },

  // Node-side tooling: bundle analysis script and tool configs.
  {
    files: ['scripts/**/*.mjs', '*.config.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node },
    rules: { ...js.configs.recommended.rules },
  },

  // Application JavaScript / JSX.
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    settings: { react: { version: '18.3' } },
    plugins: reactPlugins,
    rules: { ...js.configs.recommended.rules, ...reactRules },
  },

  // Application and unit-test TypeScript / TSX.
  ...tsRecommended,
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: '18.3' } },
    plugins: reactPlugins,
    rules: {
      ...reactRules,
      // TypeScript already reports undefined identifiers and checks prop types.
      'react/prop-types': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },

  // React Three Fiber JSX (Phase 02.3): three.js properties such as geometry, position and args
  // are not DOM attributes. TypeScript checks them against R3F's ThreeElements types instead.
  {
    files: ['src/experience/**/*.tsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },

  // Playwright end-to-end tests and their fixtures run in Node, not the browser.
  {
    files: ['tests/e2e/**/*.{js,ts}', 'playwright.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
]
