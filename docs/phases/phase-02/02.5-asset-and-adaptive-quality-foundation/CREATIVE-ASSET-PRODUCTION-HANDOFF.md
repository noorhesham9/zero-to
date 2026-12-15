# Phase 02.5 — Creative Asset Production Handoff (for Phase 03)

This is the delivery contract for future creative assets. It does **not** create any of them. No Living Zero, Origin Core, portal, material library, HDRI, campaign layer or poster exists yet; the only registered assets are the diagnostic fixtures in ASSET-REGISTRY-AND-CONTRACTS.md §4.

## 1. What each production asset must arrive with

| Item | Required | Where it is recorded |
|---|---|---|
| Original editable source (Blender / Substance / layered image / generator script) | yes, retained outside the runtime bundle | `provenance.editableSource` (repository-relative path or archive reference, never a local `C:\` path) |
| Optimized runtime file(s) per quality variant | yes | `variants[]` (`url`, `tiers`, measured `bytes`, `sha256`) |
| Texture maps, one file per role | for PBR materials | separate texture definitions with `role`, or embedded in the GLB |
| Source attribution, licence, owner | yes | `provenance.source`, `licence`, `owner` |
| Dimensions / geometry statistics | yes | variant `width`/`height`, `triangles`/`vertices` (measured by tool, never estimated) |
| Runtime usage (which scene, required or optional, priority P00–P04) | yes | `required`, `priority`, the scene that acquires it |
| Fallback (poster, simpler variant or DOM-only) | yes for required visuals | `fallback` id, or a Lite `poster` variant |
| Review status | yes | `provenance.reviewStatus`: `concept` → `pending-review` → `approved` (production registry accepts only real production assets; `diagnostic` is rejected) |

An asset without recorded source, licence and owner does not ship (AGENTS.md "Asset licensing"). Stock or AI-generated imagery is never presented as agency, client or team material.

## 2. Formats accepted by the foundation (implemented and browser-tested)

| Kind | Format | Notes |
|---|---|---|
| Models | **GLB** (preferred) or **glTF + relative external .bin / images** | static meshes; `instancing: "clone"`; skinned / morph models need `SkeletonUtils.clone` and are rejected by validation until supported |
| Compressed textures | **KTX2 / Basis Universal** (UASTC for normal and detail maps, ETC1S for large colour maps) | transcoded at runtime to the GPU's format (ASTC, BC7, ETC2, ...) by the locally served transcoder |
| Ordinary textures / images | PNG, WebP, JPEG (AVIF for DOM images) | decoded through `createImageBitmap` |
| Environment | **Radiance .hdr** (equirectangular) | prefiltered with PMREM on the shared renderer; keep source maps small (≤ 1k × 512 for runtime) |
| Lite / reduced-motion fallback | poster image variant of the model | the same asset id, variant `lite-poster` |

**Not ready (documented, not claimed):** Draco and Meshopt geometry compression (no decoder installed or initialized: adding one requires its decoder files, licence review, lazy loading and cancellation tests); EXR environments; skinned or morph animation; video textures.

## 3. PBR texture roles and colour spaces (implemented: `textureSupport.ts`)

| Role | Colour space | Why |
|---|---|---|
| base-color, emissive | sRGB | colour data authored in sRGB |
| normal, roughness, metalness, ambient-occlusion, occlusion-roughness-metalness (packed), displacement, data | linear (`NoColorSpace`) | numeric data; converting it would corrupt shading |

The loader sets the colour space from the declared role; the KTX2 test verifies that the file's own transfer function (DFD) matches the role. glTF files carry their own material bindings and three.js applies the glTF colour rules.

A generated concept image is **not** a physically based material: a material needs at least base colour, normal and an occlusion/roughness/metalness map authored or baked for the model's UVs.

## 4. Quality variants (per asset, where it makes sense)

| Tier | Model target (guide, to be tuned on real scenes) | Textures |
|---|---|---|
| Ultra | full detail | full resolution KTX2 |
| High | ~25–50 % triangles of Ultra | one mip level down |
| Balanced | ~10 % | two mip levels down |
| Lite | poster image or minimal mesh; DOM content must not depend on it | smallest |

Variant resolution picks the nearest tier, cheaper on a tie, so an asset may provide fewer variants than tiers.

## 5. Delivery checklist (Phase 03)

1. Files in `client/public/assets/<family>/<id>/` (or imported through Vite when hashed URLs are wanted), never in `diagnostics-assets/`.
2. Measure bytes and SHA-256 with a script, triangles and vertices with the glTF tooling; record them in the definition.
3. Register with `origin: "production"` and real provenance; `reviewStatus: "approved"` only after the owner's approval.
4. Add a browser test: renders on the shared renderer, correct colour space, Lite fallback, missing-file fallback, disposal counts.
5. Record the transfer cost in the performance report; no asset enters the initial entry.

## 6. Repository storage of asset files

The repository uses `core.autocrlf=true` on Windows. Any folder holding runtime asset files must carry a `.gitattributes` with `* binary` (as `client/diagnostics-assets/.gitattributes` does), so that JSON-based `.gltf` files and text headers (HDR) are stored and checked out byte-exact and their recorded SHA-256 values stay valid.
