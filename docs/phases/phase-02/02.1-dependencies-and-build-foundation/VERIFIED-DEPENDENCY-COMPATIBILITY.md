# Phase 02.1 — Verified dependency compatibility

Verification date: **2026-12-11**. Sources:

- **npm registry metadata**, read with `npm view <pkg>@<version> peerDependencies engines license dependencies time` against `registry.npmjs.org`.
- **Official maintainer pages**, fetched the same day:

| Topic | URL |
|---|---|
| R3F installation (React pairing) | https://r3f.docs.pmnd.rs/getting-started/installation |
| Drei 9.122.0 manifest | https://raw.githubusercontent.com/pmndrs/drei/v9.122.0/package.json |
| R3F 8.18.0 manifests | https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/packages/fiber/package.json and …/v8.18.0/package.json |
| Vitest requirements | https://vitest.dev/guide/ |
| Playwright requirements | https://playwright.dev/docs/intro |
| GSAP licence | https://gsap.com/standard-license (served as https://gsap.com/community/standard-license/) |
| three.js licence | https://github.com/mrdoob/three.js/blob/dev/LICENSE |
| Zustand | https://github.com/pmndrs/zustand |

After installation, every claim was checked again against the installed `node_modules/<pkg>/package.json` and by executing the smoke tests.

Phase 01's recommendations were treated as hypotheses. The registry has moved on since then: React 19.3, Vite 8.4, R3F 9.8, Drei 10.7, TypeScript 7.0 and Vitest 5.1 are now the `latest` tags.

## 1. Compatibility matrix

| Package | Current (before) | Selected (exact) | Peer dependencies (published) | Node support | Licence | Evidence | Decision |
|---|---|---|---|---|---|---|---|
| react, react-dom | 18.3.1 | 18.3.1 (unchanged, `^18.3.1`) | — | — | MIT | Installed; one copy in the tree | **Keep React 18.** No upgrade to 19.3.1 |
| vite | 6.3.5 | **6.4.6** | optional only | ^18 \|\| ^20 \|\| >=22 | MIT | Registry; `previous` dist-tag = last 6.x | **Same-major security update.** 6.3.5 has dev-server advisories fixed only in ≤6.4.3+ (see licence report §4). No migration to Vite 7/8. |
| @vitejs/plugin-react | 4.3.4 | 4.3.4 (unchanged) | vite ^4.2 \|\| ^5 \|\| ^6 \|\| ^7 | — | MIT | Registry (4.7.0 range checked) | Keep |
| three | — | **0.173.0** | — | — | MIT | R3F 8.18.0 peer `>=0.133`; Drei 9.122.0 peer `>=0.137`; transitive peers up to `>= 0.159` (gainmap-js), `>= 0.151` (three-mesh-bvh 0.7) | Selected as the **last three.js release before** R3F 8.18.0 and Drei 9.122.0 were published (three 0.173.0 on 2025-01-31; R3F/Drei on 2025-02-19; 0.174.0 on 2025-02-27). The newest release (0.187.0) satisfies the `>=` ranges on paper, but neither React 18 line was ever released against it. |
| @types/three | — | **0.173.0** | — | — | MIT | Matches three | Install (dev) |
| @react-three/fiber | — | **8.18.0** | react `>=18 <19`, react-dom `>=18 <19`, three `>=0.133` (expo/react-native optional) | — | MIT | Registry + fiber package.json at tag v8.18.0; docs: "@react-three/fiber@8 pairs with react@18, @react-three/fiber@9 pairs with react@19" | Final 8.x release. **9.x rejected** (requires React 19) |
| @react-three/drei | — | **9.122.0** | react `^18`, react-dom `^18`, @react-three/fiber `^8`, three `>=0.137` | — | MIT | Registry + package.json at tag v9.122.0 | Final 9.x release. **10.x rejected** (pairs with R3F 9 / React 19). Import helpers individually in future phases. |
| gsap | — | **3.15.1** | — | — | GSAP Standard "no charge" licence | Registry `license` field; gsap.com licence page | Install. `ScrollTrigger.js` and `Flip.js` ship in the public npm package (verified in `node_modules/gsap`). 4.0 is beta only. |
| zustand | — | **5.1.0** | react `>=18`; immer, use-sync-external-store, @types/react optional | `>=12.20` | MIT | Registry | Install |
| react-router-dom | 7.6.3 | **7.18.7** | react `>=18`, react-dom `>=18` | `>=20` | MIT | Registry | **Same-major security update.** 7.6.3 is affected by advisories fixed in 7.18.x. Still unused by the app. |
| typescript | — | **5.9.3** | — | `>=14.17` | Apache-2.0 | Registry | Final 5.x. 6.0.3 and 7.0.2 deferred (see §2) |
| vitest | — | **5.1.2** | vite `^6.4.0 \|\| ^7 \|\| ^8` | `^22.12.0 \|\| ^24 \|\| >=26` | MIT | Registry; docs: "Vitest requires Vite >=v6.4.0 and Node >=v22.12.0" | Install. Compatible only because Vite moved to 6.4.6. Node 22.20.0 satisfies `^22.12.0`. |
| @playwright/test | — | **1.66.0** | — | `>=20`; docs: "latest 22.x, 24.x or 26.x"; Windows 11+ | Apache-2.0 | Registry; docs | Install; Chromium only |
| eslint & plugins, globals, @types/react(-dom) | as before | unchanged | — | — | MIT | — | Keep. ESLint 9.17 carries 2 low advisories (licence report §4) |

## 2. Rejected or deferred versions

| Candidate | Reason |
|---|---|
| React 19.x | Not authorized (spec §11: no forced React major upgrade) |
| @react-three/fiber 9.x / 10 alpha | Peer React 19 |
| @react-three/drei 10.x / 11 alpha | Pairs with R3F 9 / React 19 |
| three 0.174.0 – 0.187.0 | Released after the final React 18 R3F/Drei lines. Satisfies the peer ranges, but runtime compatibility of R3F 8 / Drei 9 with them is untested by their maintainers. |
| Vite 7.x / 8.x | Framework/tooling major migration not authorized; 6.4.6 resolves the advisories |
| Vitest 4.1.12 | Works with Vite 6.3+, but 5.1.2 is the documented current line and is compatible once Vite is 6.4.6 |
| TypeScript 6.0.3 | Transition release with changed defaults and deprecations. No benefit for a new `allowJs` setup; reconsider in a later phase. |
| TypeScript 7.0.2 | New native compiler line. Not adopted in the same step as introducing TypeScript; reconsider later. |
| GSAP 4.0.0-beta | Pre-release |

## 3. Final dependency-tree assessment

Commands: `npm ls --depth=0`, `npm ls --all`, `npm ls <pkg> --all`, and inspection of the installed manifests.

| Check | Result |
|---|---|
| `npm ls --depth=0` | exit 0; no invalid or missing direct dependency |
| Unmet peers | Only **optional** ones: expo, expo-asset, expo-file-system, expo-gl, react-native (R3F), immer (zustand). Expected for a web project. |
| React runtime | **Exactly one** `react@18.3.1` and one `react-dom@18.3.1` (all other occurrences deduped) |
| three runtime | `three@0.173.0` at top level (11 dedupes), plus one nested copy, below |
| `--force` / `--legacy-peer-deps` / overrides | **Not used** |
| Framework migration | None (React 18, Vite 6, JavaScript app unchanged) |
| Secondary animation engine | None (motion/framer-motion removed; GSAP only) |

### Intentional transitive duplicates (not defects today, recorded as risks)

| Package | Copies | Cause | Impact / mitigation |
|---|---|---|---|
| three | 0.173.0 (top) + **0.170.0** nested under `stats-gl@2.4.2` | stats-gl declares `three` as a regular dependency `^0.170.0` (not a peer) | Only loaded if Drei's `StatsGl` helper is imported. Two three.js instances in one page would be a defect, so **do not use `StatsGl`** until resolved. Track in 02.3. |
| zustand | 3.7.2 (R3F 8 internal), 4.5.7 (tunnel-rat via Drei), 5.1.0 (app + Drei) | Each library pins its own major | Internal stores; no shared state across them. Acceptable. |
| scheduler | 0.21.0 (react-reconciler 0.27 for R3F 8) + 0.23.2 (react-dom) | R3F 8's reconciler | Expected for R3F 8 on React 18 |
| three-mesh-bvh 0.7.8 | — | Drei 9 requires `^0.7.8`. npm prints "Deprecated due to three.js version incompatibility. Please use v0.8.0" | Affects only Drei's BVH helpers (`Bvh`, raycast acceleration). Avoid them or verify in-browser before use (02.3+). Not overridden, because an override would hide Drei's declared range. |

## 4. What "verified" means here

| Level | Covered by | Status |
|---|---|---|
| Published compatibility (peer ranges, engines) | Registry metadata and official docs | Verified |
| Resolution and installation | `npm install`, `npm ci`, `npm ls` | Verified |
| TypeScript compilation of imports | `npm run typecheck` over the smoke test | Verified |
| Execution of non-rendering code in Node | `tests/unit/foundation-dependencies.test.ts` (three maths, R3F API surface, Drei module load, GSAP tween + plugin registration, Zustand store, React Router matching) | Verified |
| WebGL rendering, R3F Canvas in a browser, ScrollTrigger on a real page, Drei helpers at runtime | — | **NOT VERIFIED** (no scene or Canvas is authorized in 02.1; first in 02.3/02.4) |
