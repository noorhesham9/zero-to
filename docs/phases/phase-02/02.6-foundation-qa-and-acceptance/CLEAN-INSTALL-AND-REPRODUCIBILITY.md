# Phase 02.6 — Clean Install and Reproducibility

| Check | Result |
|---|---|
| `npm ci` with `client/node_modules` removed | exit 0; 373 packages; lockfile unchanged |
| `--force`, `--legacy-peer-deps`, `npm audit fix` | not used |
| Known vulnerabilities reported by npm | 0 |
| Dependencies added, removed or upgraded | none; `client/package.json` and `client/package-lock.json` are unchanged |
| Lint, typecheck, production and diagnostics builds after the install | exit 0 |
| Output of two production builds | 36 files, byte-identical (SHA-256 of every file) |

## Main versions

| Package | Version | Package | Version |
|---|---|---|---|
| react | 18.3.1 | vite | 6.4.6 |
| three | 0.173.0 | typescript | 5.9.3 |
| @react-three/fiber | 8.18.0 | vitest | 5.1.2 |
| @react-three/drei | 9.122.0 | @playwright/test | 1.66.0 |
| gsap | 3.15.1 | eslint | 9.39.5 |
| zustand | 5.1.0 | react-router-dom | 7.18.7 |

## Tools used outside the project

Lighthouse 13.8.0 and axe-core 4.14.1 were installed in a temporary directory for the audits. They are not project dependencies and left no file in the repository.

## Reproduce

```powershell
npm ci --prefix client
```

```powershell
npm run build --prefix client
```

```powershell
npm test --prefix client
```
