# Phase 02.1 — TypeScript and build configuration

## 1. TypeScript (`client/tsconfig.json`)

TypeScript 5.9.3 is used for type checking only. Vite (esbuild) does the transpiling, and `tsc` emits nothing.

| Option | Value | Why |
|---|---|---|
| `allowJs` / `checkJs` | `true` / `false` | The existing JS/JSX app is part of the program, so new TS modules can import it. It is **not** type-checked, so it needs no rewrite or annotations. |
| `strict` (+ `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedSideEffectImports`) | `true` | Applies in full to every new `.ts`/`.tsx` file |
| `jsx` | `react-jsx` | React 17+ automatic runtime, matching `@vitejs/plugin-react` |
| `lib` / `target` | `ES2022`, `DOM`, `DOM.Iterable` / `ES2022` | Browser app |
| `module` / `moduleResolution` | `ESNext` / `bundler` | Matches Vite's resolution, including package `exports` subpaths such as `gsap/ScrollTrigger` and `zustand/vanilla` |
| `types` | `["vite/client"]` | `import.meta.env`, `import.meta.glob`, and asset imports (`*.webp` → `string`) |
| `isolatedModules`, `moduleDetection: force`, `resolveJsonModule`, `useDefineForClassFields` | `true` | Compatible with esbuild's per-file transpilation |
| `skipLibCheck` | `true` | Does not type-check third-party declaration files. Standard for apps; avoids failures from `@types/*` internals. |
| `noEmit` | `true` | Type checking only |
| `include` | `src`, `tests/unit` | App sources and unit tests. The Playwright tests and Node tooling scripts are plain JS checked by ESLint. |

Script: `npm run typecheck` → `tsc -p tsconfig.json`. It exits 0.

No `@types/node` was added. The unit tests read installed manifests through Vite's `import.meta.glob(..., { query: "?raw" })` instead of `node:fs`, so Node globals are not needed in the strict TS program.

**Deliberately not done:**

- No application file was converted to TypeScript.
- No engine, store, scene or route contracts were added (that is 02.2+).
- The only `.ts` files are the two unit tests.

## 2. Build configuration

- `client/vite.config.js` is **unchanged**: `defineConfig({ plugins: [react()] })`.
- The production build is the same Vite 6 build as before. With Vite 6.4.6 it produces the same content hashes as the 6.3.5 baseline (`index-DuSL_EqC.js`, `index-CKf-WsNl.css`).

`client/vitest.config.js` merges the Vite config and adds:

- `test.include: ["tests/unit/**/*.test.{ts,js}"]`
- `environment: "node"`

Unit tests therefore resolve assets exactly like the app build. Playwright specs are excluded.

`client/playwright.config.js` (see `AUTOMATED-TESTING-FOUNDATION.md`):

- Port **4317** with `strictPort`, served by Playwright's own `webServer`; `reuseExistingServer: false`.
- Two Chromium projects.
- Reports go to `test-results/` and `playwright-report/`, which are git-ignored.

## 3. ESLint (`client/eslint.config.js`)

Changes:

- `ignores` now also covers the generated `test-results`, `playwright-report`, `reports` and `coverage` folders.
- A new block for Node-side tooling (`scripts/**/*.mjs`, `*.config.js`) uses Node globals and `@eslint/js` recommended rules.

The existing React/JSX rule block is unchanged. TypeScript files are **not** linted. Adding `typescript-eslint` was not authorized as a dependency; strict `tsc` covers the TS files. Recorded as deferred.

## 4. Scripts (`client/package.json`)

| Script | Command | Verified |
|---|---|---|
| `dev` | `vite --host` (unchanged) | Not started in 02.1 (would expose a LAN dev server; behaviour unchanged) |
| `build` | `vite build` | exit 0 |
| `preview` | `vite preview` | Used through Playwright's `webServer` with an explicit host and port |
| `lint` | `eslint .` | exit 0 |
| `typecheck` | `tsc -p tsconfig.json` | exit 0 |
| `test` | `vitest run` | exit 0 |
| `test:watch` | `vitest` | Interactive. Same configuration as `test`; not run in a non-interactive session. |
| `test:e2e` | `playwright test` | exit 0 |
| `test:e2e:ui` | `playwright test --ui` | Interactive UI. Same configuration as `test:e2e`; not opened. |
| `analyze:bundle` | `node scripts/analyze-bundle.mjs` | exit 0 |
| `check` | `npm run lint && npm run typecheck && npm run test && npm run build` | exit 0 |

The results of these commands are in `PHASE-02.1-DELIVERY-REPORT.md` §Validation.

`engines`: `node ^22.12.0 || ^24.0.0 || >=26.0.0`, `npm >=10`. This is exactly the intersection of Vitest 5 (`^22.12.0 || ^24 || >=26`), Playwright 1.66 (`>=20`) and Vite 6.4 (`^18 || ^20 || >=22`).

`packageManager`: `npm@10.9.3`. It records the npm version used to write the lockfile; Corepack is not required.
