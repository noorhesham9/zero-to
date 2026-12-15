# Phase 02.6 — Consolidated Foundation Risk Register

Classes: **CLOSED** (verified closed), **CRITICAL** (open critical foundation defect), **CONDITION** (open, noncritical), **UNAVAILABLE** (not verified, environment unavailable), **DEFERRED** (approved future phase), **OWNER** (owner input required).

## Closed in this phase

| # | Risk | Class | Evidence |
|---|---|---|---|
| R1 | Automatic quality cannot recover at 60 or 75 Hz | CLOSED | AUTOMATIC-QUALITY-UPGRADE-AND-REFRESH-RATE.md |
| R2 | Active demand motion not measured; half-rate rendering | CLOSED | ACTIVE-DEMAND-RENDERING-AND-SAMPLING.md |
| R3 | Quality changes during transitions | CLOSED | ACTIVE-SCENE-TRANSITION-QUALITY-VERIFICATION.md |
| R4 | Context restoration warning | CLOSED | WEBGL-CONTEXT-RESTORATION-WARNING-INVESTIGATION.md |
| R5 | Hold and full-suite test instability (two other rare cases: R34) | CLOSED | HOLD-STABILITY-ROOT-CAUSE-AND-CORRECTION.md; AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md |
| R10b | A required asset that never answers kept its scene pending | CLOSED | bounded waiting, ASSET-MANAGEMENT-AND-RESOURCE-OWNERSHIP-REGRESSION.md section 4 |
| R32 | Automatic quality did not react at about 1 fps | CLOSED | ADAPTIVE-QUALITY-HARDENING-REPORT.md section 3 |
| R6 | Memory growth in long sessions | CLOSED | page processes level without network recording (136 → 139 MB in 30 min); LONG-SESSION-CPU-GPU-RESOURCE-SOAK.md section 4 |

## Open critical foundation defects

None known.

## Open, noncritical conditions

| # | Risk | Class | Effect and mitigation |
|---|---|---|---|
| R7 | Quality thresholds are provisional | CONDITION | measured with diagnostic loads; measure again in 03.8 and 12 |
| R8 | Displays below 55 Hz stay at Balanced | CONDITION | manual preference available |
| R9 | Restoration after 5 s, or a fourth loss in one page load, leaves the page DOM-only | CONDITION | designed and readable; a reload recovers |
| R10 | A required asset that fails or times out during the first preparation is not retried automatically | CONDITION | DOM content stays; decide per scene in 04 and later |
| R11 | A lazily loaded route or engine chunk can fail after a network interruption | CONDITION | observed once on the test machine (`ERR_NETWORK_CHANGED`); error page or DOM-only state; consider a single retry in 13 |
| R12 | GPU memory is estimated, not measured per page | CONDITION | device measurement in 12 and 13 |
| R13 | The renderer chunk (191.81 kB) uses part of the hero budget of 1.5–3 MB | CONDITION | small share; hero assets must fit the rest. BUNDLE-AND-LAZY-LOADING-REGRESSION.md |
| R34 | Two tests can fail rarely (once each in the final critical runs) | CONDITION | no critical product effect; one is test timing, the other one extra frame with reduced motion. AUTOMATED-REGRESSION-AND-STABILITY-REPORT.md section 6 |
| R33 | No timing profile of the laboratories | CONDITION | measure real scenes in 03.8 |

## Not verified: environment unavailable

| # | Risk | Class | Needed |
|---|---|---|---|
| R14 | Safari on macOS, iPhone and iPad; WebKit | UNAVAILABLE | Apple devices; permission to download Playwright WebKit (which is not Safari) |
| R15 | Physical Android and iOS performance, touch, safe areas | UNAVAILABLE | one phone of each kind |
| R16 | Screen readers | UNAVAILABLE | NVDA or VoiceOver session by a person |
| R17 | Real data-saver behaviour | UNAVAILABLE | Android Chrome with Data Saver; emulation passed |
| R18 | Displays other than 75 Hz | UNAVAILABLE | 60, 120 and 144 Hz displays; synthetic tests passed |

## Deferred to approved phases

| # | Risk | Class | Phase |
|---|---|---|---|
| R19 | Complex geometry silhouette | DEFERRED | 03, mandatory prototype |
| R20 | ETC1S, Draco, Meshopt, skinned and morph assets | DEFERRED | 03 |
| R21 | Final typography and font cost | DEFERRED | 03 |
| R22 | Contrast over live cinematic scenes | DEFERRED | 03 and later |
| R23 | Final cinematic performance | DEFERRED | 03.8, 04, 13 |
| R24 | Field Core Web Vitals (INP, p75) | DEFERRED | after a production release |
| R25 | Live contact API, MongoDB persistence, e-mail delivery | DEFERRED | 09, with backend authorization |
| R26 | Deployment isolation, SPA rewrite, cache headers | DEFERRED | separately authorized deployment work |

## Owner input required

| # | Input | Class |
|---|---|---|
| R27 | Official logo master, brand guidelines | OWNER |
| R28 | Campaign source material and permission to use it | OWNER |
| R29 | Team photography and its rights | OWNER |
| R30 | Licences for existing stock images in the repository | OWNER |
| R31 | Physical test devices | OWNER |
