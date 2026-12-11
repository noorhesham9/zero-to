# Phase 02.1 — Initial state and baseline

Captured 2026-12-11 22:11:25 +02:00, before any Phase 02.1 change. The raw capture is in the session scratchpad (`…\scratchpad\p021\initial-state.txt`, `legacy-initial.txt`, `npm-ls-before.txt`, `build-before.log`, `lint-before.log`). Git commands used `GIT_OPTIONAL_LOCKS=0`.

## 1. Repository

| Item | Value |
|---|---|
| Working directory / toplevel | `C:/workspace/zero-to` |
| Remote | `origin https://github.com/noorhesham9/zero-to.git` |
| Branch | `main` |
| HEAD | `301cf6feffc9b5b93f1745052894fac9cd8d2f32`, **matches the expected Phase 02.0 commit** |
| Working tree | Clean: no staged, unstaged or untracked changes (ignored: `node_modules`, `dist`, the local agent pack) |
| Unexpected owner changes | None |
| Local refs | `main` 301cf6f, `old-zeroto` 75a0118, the pre-existing tool ref `refs/codex/turn-diffs/…` b350fe6d (untouched) |
| Remote-tracking refs | `origin/main` 518bc68, `origin/old-zeroto` 75a0118 |
| `git ls-remote` | `main` 518bc68, `old-zeroto` 75a0118 |
| Worktrees / stash | 2 (`zero-to`, `old zeroto`) / 0 |
| Node / npm | v22.20.0 / 10.9.3 |
| Spec SHA-256 | `093d1c73622f673219ac7db0466c0a85f178f6198bacefe751261c4f742a7d61` |
| Legacy fingerprint | Identical to the Phase 02.0 capture (`diff` of the two outputs is empty) |
| Backend fingerprint (`git ls-files -s Server` / content hash) | `a7e57780…08fc0` / `6a9a875f…89d7` |

## 2. Manifests and lockfiles (SHA-256)

| File | SHA-256 |
|---|---|
| `client/package.json` | `a7deaf16c18a98380d8a7d5eece52a1d87ad45d88481d9e273e9cd28da581ada` |
| `client/package-lock.json` | `91efb29ea23c0b935a6fc897f88dcabab5f628255c45baae655fdb1996cb9666` |
| `client/yarn.lock` | `54e5364ac07962c0b0fba8d5eeb55802f3d04110d0bc378cdfb75652ceee8147` |
| `Server/package.json` | `eba317032b7d67ed6812d71fe9d15c824ab627937dce1a818ef8ec603167c3d1` |
| `Server/package-lock.json` | `494e10751d6cefe7dcd4622107ba644e94b306f524f64664fe18b907a7190fec` |
| `client/vite.config.js` | `5cabb639b6b62e19064337abc9f5b4fda0f83e50a47396ca9a3bba388abfdd13` |
| `client/eslint.config.js` | `92d897f27ec0b92b0c0abd07a1ad438d07bfe4753ff99ddaaa5ef988b319b91e` |

Scripts at start: `dev` (`vite --host`), `build` (`vite build`), `lint` (`eslint .`), `preview` (`vite preview`). No test, typecheck or analysis scripts. ESLint 9 flat config covering `**/*.{js,jsx}` only.

## 3. Installed dependency tree at start (`npm ls --depth=0`, exit 0)

| Runtime | Version | Dev | Version |
|---|---|---|---|
| react / react-dom | 18.3.1 / 18.3.1 | vite | 6.3.5 |
| react-router-dom | 7.6.3 (unused) | @vitejs/plugin-react | 4.3.4 |
| @mui/material / joy / icons-material | 6.4.8 / 5.0.0-beta.52 / 6.3.0 | eslint / @eslint/js | 9.17.0 / 9.17.0 |
| @emotion/react / styled | 11.14.0 / 11.14.0 | eslint-plugin-react / -hooks / -refresh | 7.37.3 / 5.1.0 / 0.4.16 |
| @fortawesome/* (5 packages) | 6.7.2, react-fontawesome 0.2.2 | globals | 15.14.0 |
| motion | 11.15.0 | @types/react / -dom | 18.3.18 / 18.3.5 |
| swiper | 11.1.15 | | |
| formik / yup / axios | 2.4.6 / 1.6.1 / 1.10.0 | | |
| i18next / react-i18next / languagedetector | 24.2.0 / 15.2.0 / 8.0.2 | | |
| js-cookie | 3.0.5 | | |

Correction to Phase 01 (`DEPENDENCY-COMPATIBILITY.md` §1.1): the Font Awesome packages, `@mui/icons-material` and `js-cookie` **were** installed locally; Phase 01 listed them as not installed.

## 4. Baseline validation (MEASURED NOW, before any change)

| Command | Result |
|---|---|
| `npm run build` | exit 0, 40 modules, built in 1.15 s |
| `npm run lint` | exit 0, no findings |
| Tests | none exist |

| Output | Raw | gzip (Vite) | gzip -9 (GNU gzip) |
|---|---|---|---|
| `assets/index-DuSL_EqC.js` | 155,081 B | 50.21 kB | 50,099 B |
| `assets/index-CKf-WsNl.css` | 8,926 B | 2.99 kB | 3,006 B |
| `index.html` | 515 B | 0.32 kB | — |
| 4 campaign WebP (lazy) | 277,934 B | — | — |
| Total `dist` (incl. 22 copied public files) | 26,364,429 B | — | — |

The JS and CSS file names (content hashes) are identical to the Phase 02.0 build, so the Phase 02.0 figures (50.21 kB / 2.99 kB) are confirmed as current.

Pre-existing `npm audit` result (measured right after the dependency removal, which does not add packages): 20 advisories (1 critical, 13 high, 3 moderate, 3 low). All were in development tooling or in the then-unused `react-router-dom`, and none was introduced by this phase. Details: `DEPENDENCY-AND-LICENCE-REPORT.md` §4.
