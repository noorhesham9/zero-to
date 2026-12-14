# Phase 02.4 — Normalized Progress Contract

Source: `experience/motion/progress.ts`. Tests: `motion-foundation.test.ts`, browser unified and composition specs.

## 1. Semantics

- One authoritative `ProgressValue` per motion domain: scene scroll progress, transition progress, hold progress, local animation progress. Independent domains are **not** merged into one global scalar.
- Range `[0, 1]`. `set(v)`: out-of-range numbers and ±Infinity are **clamped**; `NaN` and non-numbers are **rejected** (value unchanged, `set` returns false, `rejected` counter +1). Setting the same value does not notify.
- `direction`: +1 increasing, −1 decreasing, 0 after `reset()`.
- `seek(v)` = `set(v)` (position-based; no hidden history). `reset()` → 0. Reverse is a timeline operation (MotionHandle.reverse); the progress simply reports the decreasing values.
- `suspend()` keeps updating the value but defers notifications; `resume()` delivers one notification if it changed.
- `subscribe(fn, { immediate })` returns an unsubscribe function; `dispose()` clears subscribers and ignores further sets.
- Per-frame values never go through React state; React receives coarse state only (hold state, lab status).

## 2. Shared consumers (one value → many)

| Progress | Consumers |
|---|---|
| `lab:unified` | DOM translateX, DOM opacity, CSS custom property `--p`; cube position x, cube scale, camera z, material colour (orange→lime) |
| `lab:scroll` | DOM typography translateX; cube rotation y |
| `lab:composition` | composition pose → sphere position + scale (WebGL) and CSS mask centre/radius on the "behind" segment, decorative back layer placement |
| `lab:transition` | technical veil opacity |
| hold progress | ring conic gradient (`--hold-progress`), result panel opacity/scale, 3D ring scale (create) |

No consumer computes its own version of a progress.

## 3. Determinism (verified)

- Unit: consumer state at 0/.25/.5/.75/1 equals the state reached by seeking backwards (`x` −2/−1/0/1/2); composition pose identical forwards and backwards; exact screen positions 100/350/600/850/1100 px.
- Browser: DOM translateX 0/25/50/75/100 % and opacity .35/.512/.675/.838/1 identical forwards and backwards; framebuffer samples follow (orange at the 0 position, lime at the 1 position); composition masks match the rendered silhouette at 7 seek positions, during playback, paused and reversed.

Seeking backwards never depends on uninterrupted forward playback.
