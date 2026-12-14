# Phase 02.4 — Motion, Interaction & Hybrid Composition Foundation: Delivery Report

Status: **delivered, awaiting owner acceptance.** Do not treat this phase as accepted until the owner records acceptance.

## 1. Executive summary

ZERO-TO V3 now has a reusable motion and interaction foundation on top of the accepted shared renderer:

- **Motion:** GSAP 3.15.1 drives owned, scoped timelines that write authoritative normalized progress values. One clock (GSAP's ticker) serves DOM and 3D consumers. 3D consumers ask the demand renderer for exactly the frames they need, so DOM motion works without any canvas and the renderer is idle as soon as motion ends.
- **Scroll and transitions:**
  - ScrollTrigger runs on native scrolling with selective pinning and clean route exits.
  - The Scene Director gained a technical transition contract bound to its request tokens: the latest request wins and an obsolete scene never commits.
- **Holds:** one hold state machine with three distinct policies:
  - Create keeps its completed transformation.
  - Decode and Transform restore on release.

  A complete cancellation matrix is tested with mouse, touch and keyboard.
- **Hybrid Composition (owner amendment):** the foundation is implemented and verified on real compositor pixels. A real WebGL sphere passes behind one word and in front of another word of the same semantic headline, and in front of a decorative background layer, all synchronized by one progress value. It uses the single shared canvas and has a readable DOM fallback.
- **Hardware:** the smoke test passed on an NVIDIA GTX 1650 SUPER in Chrome 159, including a real tab switch.

Two defects were found and fixed during validation: unbounded timeline ownership in long-lived scopes, and an orphaned clock subscription caused by GSAP's synchronous tick on wake.

## 2. Completed scope

| Area | Delivered |
|---|---|
| Backups | pre-phase bundle + restore test; independent re-check of the 02.3 final checkpoint |
| Acceptance records | PHASE-02.3-OWNER-ACCEPTANCE.md (119/1/0/8 historical, 120/1/0/7 consolidated); Hybrid Composition amendment; roadmap |
| Hardware GPU smoke test | Chrome 159 + GTX 1650 SUPER (D3D11): scenes, persistence, demand/continuous, resize, cancellation, context loss, real tab switch |
| Motion | ProgressValue, MotionScheduler (one ticker listener), MotionScope (gsap.context, kill/revert, guards, release on completion), events, ownership/priorities, Flip check |
| Scroll | `bindScrollProgress` (ScrollTrigger, scrub, pin, reduced motion, scoped cleanup) |
| Transitions | Director `transitioning` phase, out/in phases with AbortSignal, technical veil driver |
| Interaction | InputOwnership, hold controller (Pointer Events, capture, keyboard, blur, visibility), modal-open interruption, useHold |
| Holds | HoldMachine with create (persistent), decode and transform (temporary) policies, Phase 00 timing |
| Hybrid Composition | compositionMath (exact silhouette projection), controller (masks, back layer, modes), diagnostic composition scene |
| Labs | motion lab A (unified, DOM-only), B (scroll), C (holds), D (composition), E (transitions, ownership) — diagnostics build only |
| Tests | 101 new unit (233 total), 56 new browser (168 total), hardware and evidence projects |
| Evidence and docs | 24 screenshots, 8 JSON files, 4 recordings (outside Git), 24 reports |

Commits and the final external checkpoint are listed in the final chat report (kept outside the repository to avoid self-referential hashes).

## 3. Results

| Check | Result |
|---|---|
| npm ci / ls / audit | exit 0, lockfile unchanged / exit 0 / 0 vulnerabilities |
| lint · typecheck · test · build · check | exit 0; **233** unit tests |
| analyze:bundle | 93.62 kB initial (+0.07 % vs the accepted 93.56 kB); renderer 162.98 kB lazy; no GSAP in production |
| Browser tests | **168 passed, 15 skipped, 0 failed**; 0 external requests |
| Motion stability ×3 | **171/171** (57 tests × 3), 0 flaky — after fixing the defect an earlier ×3 run exposed |
| Hardware | passed (one desktop GPU) |
| Protection | legacy, backend, spec unchanged; no push, deployment, Vercel, branch or worktree |
| Checklist | PASS 98 · PARTIAL 2 · FAIL 0 · NOT VERIFIED 6 · TOTAL 106 |

## 4. Limitations

- Motion and composition were measured on SwiftShader; the hardware test covered the renderer only (one GPU).
- Playwright cannot reproduce hidden tabs. The real tab switch was verified only for the renderer.
- Circular masks are exact only for sphere-like silhouettes; the Living Zero needs another silhouette source (Phase 03).
- Not verified: Safari, Firefox, real devices, pen input, scrollbar dragging, long tasks, Web Vitals and GPU memory in bytes.
- All lab content is technical and diagnostic, not final art direction. The diagnostics build must never be deployed.
- Earlier risks remain open: SPA rewrite, deployment isolation, the Contact API HTTP 500, assets, typography and licensing.

## 5. Recommendation

**READY WITH DOCUMENTED CONDITIONS** for owner review (conditions: PHASE-02.4-ACCEPTANCE-CHECKLIST.md). Phase 02.5 has **not** been started.
