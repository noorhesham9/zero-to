# Phase 02.5 — Experience Preferences and Save-Data

## 1. Requested versus effective quality (implemented)

- **Requested** = the user preference: `auto` (default) or a manual tier.
- **Effective** = the tier actually applied: in `auto`, the measured tier after caps (software renderer → Balanced, Save-Data → Lite); in manual mode, the chosen tier.
- The snapshot carries both, plus `mode`, `renderScale` and a human-readable `reasons[]` list. The quality laboratory shows requested, effective, render scale, drawing-buffer size, asset variant, sampling window, cooldown, locked tiers and the data-saver state (`evidence/11…14-quality-*.jpg`).
- **Renderer fallbacks are separate:** WebGL unavailable and context loss make the composition DOM-only regardless of preference (Phase 02.3 / 02.4A behaviour, preserved).

## 2. Persistence (implemented: `preferences.ts`)

- `localStorage["zero-to.experience.quality.v1"]` = `auto` | `ultra` | `high` | `balanced` | `lite`. Choosing `auto` removes the key.
- Invalid stored value → ignored, removed, preference `auto`, `recoveredFromInvalid: true`.
- Storage unavailable (blocked, privacy mode) → the preference lives in memory for the session (`persistence: "memory-only"`); unit-tested.
- No cookie, Service Worker or IndexedDB. Nothing is sent to a server.

Browser ("manual preference persists…"): Ultra chosen with the native radio group → stored → reload → still Ultra (`persistence: "stored"`); keyboard Arrow Down moves the radio selection to High; a stored `"cinematic-max"` is recovered to `auto` and removed.

## 3. Save-Data (implemented; browser verification **emulated**)

- Read once from `navigator.connection.saveData` (advisory, local).
- Effect in `auto`: tier capped at **Lite** (poster variant, DOM composition, smallest render scale).
- Optional assets (P04: the studio HDR) are **deferred** — not requested — even when the user then picks a manual tier; required assets still load, so the experience never becomes unusable.
- Browser test: Chromium has no switch for Save-Data, so `Navigator.prototype.connection` is overridden by an init script (labelled **EMULATED** in the test name). Result: effective Lite, reason "Save-Data…", environment `deferred-save-data`, **no `.hdr` request**, no Ultra / High model request; a manual High then loads the High marker while the HDR stays deferred — `evidence/22-save-data-lite.jpg`.
- Not verified: a real browser with Save-Data on (Chrome Android "Lite mode" no longer exists; some browsers expose it through settings or extensions).

## 4. Reduced motion (implemented, tested)

- Read from `prefers-reduced-motion` (and kept current by a media-query listener).
- **Does not lower the tier** (quality is about rendering cost, not motion). The existing rules apply: continuous rendering is off (`RendererRuntime`: a continuous scene renders on demand under reduced motion), the Phase 02.4 reduced-motion rules of the Motion Engine apply, and the Hybrid Composition uses its reduced-motion mode with the readable headline.
- Browser ("reduced motion…"): `reducedMotion: true`, effective tier unchanged (Balanced on SwiftShader), composition `data-composition-mode="reduced-motion"`, headline visible — `evidence/17b-reduced-motion-quality.jpg`.

## 5. Deferred

The public Experience Settings panel (quality, sound, motion), its copy and placement belong to a later authorized phase; only the persisted preference contract exists now.
