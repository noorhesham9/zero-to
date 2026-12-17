# Milestone 01 — Engineering handoff for Claude

## Accepted boundary

The [owner decision](../../decisions/2026-12-17-ORIGIN-CORE-ENTRANCE.md) freezes the loader and corridor. The reference is the local astra/origin-paced build and its six review movies. Their hashes match the restored pre-integration checkpoint. The provisional arrival stays in place. No subsequent Hero design has started.

## Runtime

- The home index route selects origin. HeroSection loads Entrance on demand and retains the baseline DOM fallback. The App Shell, SceneHost, Scene Director, renderer, quality controller and scheduler retain their existing implementations.
- Under client/src/experience/entrance, scene.tsx prepares assets with the existing registry, leases and ResourceScope. A single shared WebGL renderer handles the warm passes, shadow map, reflection and live view. The separate, temporary artwork surface is Canvas 2D. Entrance.tsx advances the presentation on the Foundation motion scheduler. channel.ts carries one active take across the DOM and R3F trees.
- Progress weights are 22 for the loaded engine, 5 for Anton, 6 for the five decoded prints, 39 for sky transfer, 4 for decode, 5 for scene assembly and 19 for render readiness. Unknown lengths wait for completion. The GPU fence precedes the final credit. The visible percentage fades out at handoff. progress.js caps speed at 24 percentage points per second with two 200 ms filters and a 50 ms blocked-frame limit.
- The camera, timing, progress controller, original SVG, both fragment shaders and provisional destination geometry match the accepted source hashes. Keep the camera and 2.00 to 5.50 second interval coupled. The independent 5.50 second review player stays in the local prototype. No prototype controls ship.
- Printed images release at handoff. At arrival world.retireEntrance removes the stack, disposes its geometry, paper materials, title textures, shadow target and depth material. Grain, reflection and sky remain in use until scene exit. Pointer response and Hold to Create remain provisional. Explore Work points to the existing section.
- Test fresh sessions at / and navigate to /work to release the scene. The session key is zero-to:00a:seen. The production experience has no playback query switches. For recovery the baseline Hero remains available without WebGL. Retry reloads the route.

## Evidence on 2026-12-17

Production Chrome, with 1280 × 720 desktop and 390 × 844 mobile emulation. Times in milliseconds from navigation, except the final interval. Cached runs used a warm cache. Normal used 550,000 bytes/s and 40 ms latency. Slow used 240,000 bytes/s and 90 ms latency. Both throttled runs had cache disabled.

| View | Load | Ready | Handoff | Remaining cinema |
| --- | --- | ---: | ---: | ---: |
| Desktop | Cached | 920 | 6628 | 3507 |
| Desktop | Normal | 5003 | 7510 | 3507 |
| Desktop | Slow | 10462 | 12783 | 3507 |
| Portrait | Cached | 1075 | 6436 | 3507 |
| Portrait | Normal | 4916 | 7423 | 3511 |
| Portrait | Slow | 10094 | 12428 | 3507 |

All six runs stayed below measured readiness, advanced monotonically and kept the number synchronized. Largest sampled visual advance was 1.20 percentage points. One canvas remained after handoff. The runs observed 287 WebGL buffer deletions by arrival. Ten development route exits each returned to zero leases and zero motion subscribers. At arrival only the sky lease remained. Ultra and Lite produced effective pixel ratios 1 and 0.5 on the tested desktop. The adaptive default was about 0.85. Quality-dependent raster resolution can differ from the reference.

The reviewed mobile-fast movie captured a white lead-in from about:blank before navigation. The old capture script starts the screencast there. The prototype already had dark body styling. The integrated HTML paints the root and body dark immediately. The first sampled document background was #08090d in all six runs. Browser surfaces before navigation remain outside application control.

At the registered entrance frame, Chrome Ultra at pixel ratio 1 compared with the separately rendered accepted reference gave SSIM 0.999996 on both sizes with review and skip overlays hidden. This checks the handoff frame only. The stage screenshots and live timing traces are in local client/reports/entrance. Production-only physical phone performance, Safari, assistive technology, cold GPU stalls and field network timing remain unverified.

Run npm run build, npm run lint, npm run typecheck and npm run analyze:bundle in client. Build, lint, typecheck, bundle analysis and the browser script passed. All 144 focused tests across 11 files passed. They cover asset management, registry, motion, quality, renderer, ownership, routes, director, camera and progress. Run node scripts/verify-entrance.mjs with local Chrome after building for the load matrix, cache and session, skip, failure and retry, reduced motion, unavailable WebGL, context loss and recovery, resource cleanup and quality checks. No full QA or soak campaign.

## Assets and budgets

| Resource | Bytes | Source and use |
| --- | ---: | --- |
| Four WebP miniatures | 277934 | Existing campaign files, owner confirmed ownership and authorized milestone delivery |
| Proof JPEG | 48932 | Crop of the provisional render, illustrative |
| Anton WOFF2 | 18672 | Google Inc. via Fontsource, SIL OFL 1.1 in public/Anton-LICENSE.txt |
| SVG | 1794 | Owner-supplied ZERO-TO mark, matches public/Zero-To-logoWhite.svg |
| Dusk WebP | 1136240 | Generated illustrative sky from the accepted prototype, losslessly converted from 1588934-byte PNG |

The sky's decoded RGBA SHA-256 is 7fa80fdf156ee2af11bd9976b940430fb9851889b43a4886cd5d3dee2e021f02 for both files. The shader reads encoded color directly. catalog.ts records the runtime image hashes. The generated backdrop and render proof are not campaign photography. All tiers keep the source art while Foundation adjusts raster scale.

Initial JS and CSS measured 94.044 kB gzip-9 against 93.56 kB (+0.52%). The 250 kB gate passed with one Three runtime. Renderer activation was 202.642 kB gzip-9. Vite warns about a lazy chunk exceeding 500 kB raw. These are build sizes, not end-to-end transfer measurements.

## Recovery and delivery

The pre-integration main SHA is 124856cb5f4cd187af086878211194e930c9814a. The external milestone-01/20261217-165324 checkpoint includes main.bundle, local.tar, manifest and checksums. The bare restore passed fsck and 1,166 local files matched. Recover from a verified external copy or revert the milestone commit in a separately authorized change. Never rewrite history.

The remote base is 518bc6898e04b1297e01b6b9b53155fce294c52f. Fast-forward delivery includes 36 existing local Foundation-era commits. The owner confirmed both Vercel projects are isolated. Their legacy team settings were inaccessible for independent inspection. No deployment is authorized. The final SHA and delivery verification belong in the external checkpoint receipt because a commit cannot contain its own hash.
