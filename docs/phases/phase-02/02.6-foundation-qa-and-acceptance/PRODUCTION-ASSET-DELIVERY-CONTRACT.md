# Phase 02.6 — Production Asset Delivery Contract

Consolidates and extends `../02.5-asset-and-adaptive-quality-foundation/CREATIVE-ASSET-PRODUCTION-HANDOFF.md`. The typed contract is `client/src/experience/assets/contracts.ts`. **No production asset is registered today**; only diagnostic fixtures exist, and a production registry rejects them.

## 1. Fields every asset delivers

| Field | Rule | Recorded in |
|---|---|---|
| Purpose and scene | one sentence | `label`, delivery note |
| Editable source | Blender, layered image or generator script, kept outside the runtime bundle | `provenance.editableSource` (never a local drive path) |
| Runtime file per variant | site-relative URL | `variants[].url`, `format`, `tiers` |
| Dimensions | measured | `width`, `height`, `mipLevels` |
| Geometry statistics | measured by tool, never estimated | `triangles`, `vertices` |
| Texture roles and colour space | one role per texture (section 3) | `role` |
| File size, SHA-256 | measured from the delivered file | `bytes`, `sha256` |
| Dependencies | other asset ids, no cycles | `dependencies` |
| Loading priority | P00 to P04 | `priority` |
| Required or optional | required assets block scene readiness | `required` |
| Fallback | same-family asset, Lite poster or DOM-only | `fallback`, poster variant |
| Cache policy | `retain` or `release` | `cache` |
| Source, licence, owner | mandatory | `provenance` |
| Approval status | section 6 | `provenance.reviewStatus` |

## 2. Models

| Capability | State |
|---|---|
| Static GLB | **supported and browser-tested** (preferred) |
| glTF with external `.bin` and images | **supported and browser-tested**, including a missing dependency |
| Shared source geometry | supported: one cached source, reference-counted leases |
| Independent instances | supported: cloned objects that share geometry, materials and textures |
| Draco, Meshopt | **not supported**: no decoder included; needs files, licence review, lazy loading and cancellation tests |
| Skinned models | **not supported**: rejected by validation; needs `SkeletonUtils.clone` and a fixture |
| Morph animation | **not supported**: rejected by validation until verified |

Complexity guidance, to be tuned on real scenes: Ultra full detail; High about 25–50 % of the Ultra triangles; Balanced about 10 %; Lite a poster or minimal mesh. The variant resolver takes the nearest tier, cheaper on a tie, so an asset may provide fewer variants.

Additional rules: applied transforms, metres, +Y up, pivot at the transformation centre, named nodes for parts that separate, and the same bounding silhouette in every variant.

## 3. Materials

| Map | Colour space | When |
|---|---|---|
| Base colour | sRGB | textured surfaces |
| Emissive | sRGB | only for emissive detail |
| Normal | linear | surface detail |
| Roughness, metalness, ambient occlusion | linear | separate or packed |
| Packed occlusion-roughness-metalness | linear; R occlusion, G roughness, B metalness | preferred |
| Displacement | linear | optional, only with justification |

A purely parametric material (for example uniform chrome) needs no maps: deliver its parameters. **A generated beauty render is not a PBR material**, because its lighting is baked into the colour.

## 4. Textures and environments

| Topic | State |
|---|---|
| KTX2 / Basis, UASTC | supported and browser-tested; BC7 on the reference GPU, RGBA8 on the software renderer |
| KTX2 ETC1S | **not verified**: no fixture exists; verify before the first delivery that uses it |
| Transcoder | served from our origin (`/vendor/basis/`), fetched when the first KTX2 file is needed, cached for the session |
| PNG, WebP, JPEG | supported; decoded off the main path through `createImageBitmap` |
| Corrupt or unsupported texture | falls back to the declared variant or asset; the scene stays readable |
| Environment | Radiance `.hdr`, equirectangular; keep runtime maps at or below 1024 × 512; EXR is not supported |
| PMREM | generated once on the shared renderer and owned by the Asset Manager; scenes never create their own |
| Context restoration | a prefiltered environment is GPU-only and is regenerated after a loss; every other asset keeps its CPU data and uploads again (WEBGL-CONTEXT-RESTORATION-WARNING-INVESTIGATION.md) |

## 5. Rules that follow from this phase's corrections

1. A scene with tier variants must bind its slot through `bindSlotToQuality` **before** its first load. Subscribing later loses changes made during preparation (ACTIVE-SCENE-TRANSITION-QUALITY-VERIFICATION.md).
2. Assets outside a slot keep the tier they were prepared with. Decide per asset whether that is acceptable.
3. Scenes never dispose of shared assets; they release leases.
4. Waiting is bounded: 20 s without progress, 90 s per asset, 120 s per scene. Every required asset needs a fallback or an acceptable DOM-only state.
5. Each variant is checked at 60 FPS on reference hardware. Automatic recovery reaches High and Ultra only when the display refresh fits the tier budget.

## 6. Approval workflow

| Stage | Meaning | Contract value |
|---|---|---|
| Concept reference | inspiration, not shippable | `concept` |
| Pending artistic review | candidate presented to the owner | `pending-review` |
| Approved artistic direction | direction accepted, files not final | `pending-review` plus a dated owner note |
| Technical production asset | fields, sizes and hashes complete | `pending-review` |
| Runtime-verified asset | renders in the browser at each tier; fallback and disposal tested | `pending-review` plus a test reference |
| Final owner-approved asset | owner's explicit acceptance | `approved` |

## 7. Acceptance checks for every delivered asset

1. SHA-256, bytes, dimensions and statistics match the definition.
2. Correct colour space in the browser (pixel check).
3. Renders on the shared renderer at each tier without moving the silhouette.
4. Missing or corrupt file leaves a readable scene.
5. Reference counts return to zero after the scene closes; nothing grows after ten open and close cycles.
6. No new request in the initial page load.
7. Provenance, licence and owner are complete.
