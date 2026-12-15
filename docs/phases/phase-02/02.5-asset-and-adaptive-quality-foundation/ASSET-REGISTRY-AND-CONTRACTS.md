# Phase 02.5 — Asset Registry and Contracts

## 1. Contract (implemented: `client/src/experience/assets/contracts.ts`)

Each definition is discriminated by `family`:

| Field | All families | Notes |
|---|---|---|
| `id` | yes | lowercase `/`-separated segments, unique |
| `version` | yes | part of the cache key `id@version#variant`: a new version never reuses an old result |
| `label`, `priority` (0–4), `required` | yes | required assets block scene readiness; optional never do |
| `variants[]` | yes | `id`, site-relative `url`, `tiers`, optional measured `bytes`, `sha256` |
| `dependencies[]`, `fallback` | optional | dependencies are acquired/released with the asset; fallback must be the same family |
| `cache` | yes | `"retain"` (LRU) or `"release"` (dispose at 0 refs) |
| `origin` | yes | `"diagnostic"` or `"production"` |
| `provenance` | yes | `source`, `licence`, `owner`, `reviewStatus`, optional `editableSource`, `notes` |
| model | `instancing: "clone"` | variant may be `glb`, `gltf` or `poster`; `triangles`, `vertices`, `externalResources` |
| texture | `role` | variant `ktx2`/`png`/`webp`/`jpeg`; `width`, `height`, `mipLevels`, `basis` |
| environment | `mapping: "equirectangular"` | variant `hdr` |
| image | — | `png`/`webp`/`jpeg`/`avif` |

Unknown metadata stays `undefined`. Every size and SHA-256 in the diagnostic definitions comes from `client/diagnostics-assets/manifest.json`, which the generator writes from the files it produced; nothing is estimated in a definition.

## 2. Validation (implemented, unit-tested)

`validateDefinition` and `AssetRegistry.register` reject:
- malformed or duplicate ids, missing version, unknown family or format for the family;
- no variants, duplicate variant ids, unknown tiers;
- local absolute paths in URLs (`C:\…`, `\\server`, `file:`), so local Windows paths cannot reach a client;
- a diagnostic asset in a registry created with `allowDiagnostic: false` (the production registry);
- `instancing` other than `"clone"` (skinned / morph models are not supported yet);
- missing dependencies, circular dependencies, a fallback of another family, and fallback cycles (checked at registration and at resolution).

Unit tests: `tests/unit/asset-registry-and-queue.test.ts` (registration, duplicates, missing and circular dependencies, fallback chains, local paths, production rejection of diagnostic assets, variant resolution including the tie rule).

## 3. Variant resolution (implemented, tested)

`resolveVariant(id, tier)`: an exact tier match wins; otherwise the variant whose tiers are nearest; on equal distance the **cheaper** variant wins. The diagnostic marker has `ultra`, `high`, `balanced` and `lite-poster` (a PNG poster model, i.e. a textured plane, for Lite).

## 4. Registered assets (all DIAGNOSTIC)

Registered only by the asset laboratories (`client/src/experience/diagnostics/diagnosticAssets.ts`) in the dev server and the diagnostics build:

| id | family | required | priority | variants / file | fallback |
|---|---|---|---|---|---|
| diag/marker | model | yes | 1 | ultra 113,944 B · high 29,452 B · balanced 8,340 B (GLB) · lite-poster 4,177 B (PNG) | — |
| diag/external-cube | model | yes | 1 | glTF 1,906 B + .bin 840 B + .png 607 B | — |
| diag/missing-dependency | model | no | 3 | glTF referencing a file that does not exist | diag/marker |
| diag/invalid-model | model | no | 3 | 64 B of invalid GLB | diag/marker |
| diag/pattern-ktx2 | texture (base-color) | yes | 1 | KTX2 UASTC 64×64, 7 mips, 5,856 B | diag/pattern-png |
| diag/pattern-png | texture (base-color) | no | 3 | PNG | — |
| diag/corrupted-ktx2 | texture | no | 3 | 3,513 B corrupted KTX2 | diag/pattern-png |
| diag/studio-hdr | environment | no | 4 | Radiance RGBE 64×32, 8,314 B | — |
| diag/invalid-hdr | environment | no | 4 | 33 B invalid HDR | — |
| diag/poster-image | image | no | 3 | PNG 4,177 B | — |
| diag/webp-sample | image | no | 4 | existing `/project1.webp` (already shipped site image; cache "release") | — |

**No production asset is registered.** The production registry is empty until Phase 03 delivers approved assets (CREATIVE-ASSET-PRODUCTION-HANDOFF.md). `tests/e2e/assets-production.spec.js` verifies that the production build requests none of the fixtures, loaders or transcoders.
