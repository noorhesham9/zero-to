# Phase 02.5 — Legacy and Backend Protection, and Remaining Risks

## 1. Protection

| Item | Initial (pre-phase) | Before commit | After commit |
|---|---|---|---|
| Legacy `C:\workspace\old zeroto` | HEAD 75a0118 on `old-zeroto`; tracked `307b3d19…`, content `d934005d…`, listing `a3993abf…` | identical (HEAD 75a0118, `307b3d19…`, `d934005d…`, `a3993abf…`, status list identical) | reported in the final chat report |
| Backend `Server/` | index `a7e57780…`, content `6a9a875f…`, 0 changes | identical (`a7e57780…`, `6a9a875f…`, 0 changes) | 〃 |
| Master Specification | `093d1c73…7d61` | identical | 〃 |
| Accepted documentation | hashes recorded in the pre-phase backup (`state/`) | unchanged except the roadmap and the two owner-acceptance records (authorized) | 〃 |
| Frontend manifest / lockfile | `client/package.json`, `client/package-lock.json` | unchanged (no dependency added, removed or upgraded) | 〃 |

Only read-only `git` / `find` / `sha256sum` commands touched the legacy workspace. The backend was never started; no contact request or e-mail was sent (all contact tests intercepted; the network guard of every browser test records external requests and failed local requests, and fails the test on any). No GitHub push (remote `main` stays `518bc68`), no Vercel CLI or MCP use, no hosting, DNS, domain, integration or environment-variable change, no preview or deployment, no new branch, no extra worktree, no history rewrite. The diagnostics build (`dist-diagnostics/`) was never deployed. The hardware test used a temporary browser profile; the owner's Chrome profile was not used or changed. `docs.rar` (owner archive, untracked) was preserved and is not staged.

## 2. Remaining risks from earlier phases (unchanged, still open)

| Risk | Status |
|---|---|
| Production Contact API HTTP 500 (historical observation; POST, storage and e-mail delivery unverified), MongoDB and e-mail delivery | deferred (backend frozen) |
| Deployment isolation: pushing `main` may deploy | deferred; no push |
| Missing hosting SPA rewrite; not-found served with HTTP 200 | deferred |
| Final campaign source materials, team photography, creative asset licensing | owner input |
| Final typography | Phase 03 |
| Complex-geometry silhouette prototype (circular masks are exact only for sphere-like forms) | mandatory in Phase 03 |
| Contrast of text over a live cinematic scene | art direction, Phase 03+ |
| Safe areas on real devices; Safari and Firefox; screen readers | not verified |
| Physical mobile GPU performance; real-device cinematic performance | not verified |
| GPU memory in bytes; long sessions | not verified (see §3 A9) |
| Lighthouse and Web Vitals | not verified |
| Hidden-tab behaviour in real browsers (Playwright cannot hide a tab) | synthetic plus one unmodified-Chrome check |

## 3. New risks and limitations found in Phase 02.5

| # | Finding | Impact | Mitigation / owner |
|---|---|---|---|
| A1 | All loaders, quality changes and fixtures were verified with diagnostic fixtures only (small self-made GLB, glTF, KTX2, HDR) | production asset behaviour (size, decode time, memory) unknown | Phase 03 asset production must register real assets with measured sizes; re-run the stress suite with them |
| A2 | KTX2 fixtures use UASTC only; ETC1S was not produced | ETC1S path untested | add an ETC1S fixture when the toolchain is chosen (Phase 03) |
| A3 | Draco and Meshopt decoders are not included (documented, not claimed) | compressed geometry cannot be loaded yet | add and verify when the geometry pipeline is chosen |
| A4 | Skinned / animated models: `SkeletonUtils.clone` approach documented, not exercised by a fixture | per-instance animation of skinned models unverified | add a skinned fixture with the first animated asset |
| A5 | The Basis transcoder (`basis_transcoder.wasm`, 247.53 kB gzip-9) is emitted in every build and fetched the first time a KTX2 asset loads | one-off transfer on first compressed texture | served from our origin with fixed names; cache headers are a deployment task |
| A6 | Save-Data is verified by emulation (`navigator.connection` overridden) and `effectiveType` signals only; Safari and Firefox expose neither | data saving there depends on the manual preference | the manual preference is always available |
| A7 | Automatic quality on the software renderer is capped at Balanced; the downgrade from real slow frames was verified with a fragment-heavy diagnostic load on SwiftShader, and on hardware only for tier application | real-world automatic tiering thresholds are provisional | tune thresholds with real scenes (Phase 03+) and real devices |
| A8 | Shader programs are cached per material variant by three.js; a tier change can add a program that stays cached | counted and explained in the stress report; bounded by the number of variants | — |
| A9 | Memory accounting is an estimate (bytes declared by loaders, counts from `renderer.info`); physical GPU memory was not measured | cache budget (96 MiB) is approximate | measure on devices |
| A10 | After a context restoration, disposing objects created before the loss makes the browser log `WebGL: INVALID_OPERATION: delete: object does not belong to this context` (three.js listeners from the lost context) | console warning only; no exception, no visual effect | — |
| A11 | Drawing on a context that is already lost (before its event) made three.js throw when a new program was needed; corrected in this phase (draw skipped and counted) | — | regression test added (ASSET-FAILURE-CONTEXT-LOSS-AND-RECOVERY.md §3) |
| A12 | Some new browser tests are timing-sensitive under heavy parallel load; three were hardened during this phase (see the test report) | possible rare flakes on slow machines | assertions compare recorded times, not test duration |
| A13 | The diagnostics build contains the labs, fixtures and diagnostic globals | must never be deployed | production build verified free of them (assets-production.spec) |

## 4. Future phase responsibilities

| Phase | Responsibility |
|---|---|
| 02.6 | Phase 02 cross-system QA gate (see the delivery report recommendation) |
| 03 | real assets through the Asset Registry (handoff contract), complex-geometry silhouette prototype, candidate typography, ETC1S / geometry compression decisions |
| 04–08 | scenes declare their assets per tier and use scene-scoped leases |
| 12–14 | real-device quality thresholds, GPU memory, Safari / Firefox, Lighthouse and Web Vitals |
| deployment | SPA rewrite, cache headers for `/vendor/basis/`, isolation, push (separately authorized) |
