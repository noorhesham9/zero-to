# Phase 02.5 — KTX2 and Texture Pipeline

## 1. Implementation (`loaders/textureLoader.ts`, lazy chunk)

- **KTX2:** bytes fetched with real progress (the transfer size is captured before parsing, because the worker transfer detaches the buffer) → three 0.173.0 `KTX2Loader` → `CompressedTexture`. The KTX2 loader is a **renderer-bound service** (`gpu.service("ktx2")`): created on first use with `detectSupport(sharedRenderer)` and `setWorkerLimit(2)`, reused by every request, disposed only when the shared renderer shuts down. A request never terminates the pool while another request needs it.
- **Format support:** `detectSupport` reads the shared renderer's extensions; the transcode target is chosen from them (ASTC, BC7, ETC2, BC1/BC3, PVRTC, else uncompressed RGBA8). The loader records the actual target (`facts.transcodedTo`).
- **Colour space:** set from the declared texture role (`base-color` / `emissive` → sRGB, data roles → linear). The file's own DFD transfer function is compared with the role (`roleColorSpaceMatches`).
- **Ordinary images:** PNG / WebP / JPEG → `createImageBitmap` → `Texture` (mipmaps, linear filtering).
- **Cancellation:** a worker transcode cannot be interrupted. A consumer that leaves during `decoding` orphans the entry; if nobody re-attaches before the transcode settles, the late texture is disposed immediately (late-result cleanup; unit "disposes a late result when the consumer left during an uninterruptible decode"). A new consumer arriving meanwhile re-attaches instead of decoding twice (unit "re-attaches a new consumer…").
- **Fallback:** a failed transcode or unsupported file fails with `decode` / `unsupported`; the registered fallback (`diag/pattern-png`) is used.

## 2. Transcoder resources (verified)

| File | Source | Size | SHA-256 | Licence |
|---|---|---|---|---|
| `basis_transcoder.js` | `node_modules/three/examples/jsm/libs/basis/` of three 0.173.0, copied byte-for-byte | 57,529 B | `8478b5b6…441696a1` | Apache-2.0 (Binomial LLC, Basis Universal; distributed with three.js, MIT) |
| `basis_transcoder.wasm` | same | 527,333 B (247.53 kB gzip-9, Node zlib level 9) | `6cf17dc8…7967630a` | Apache-2.0 |

- Served from **our own origin** at `/vendor/basis/` by the `zero-to:static-files` Vite plugin (dev server and every build). No CDN, no secret-bearing URL. Version compatibility is guaranteed by copying from the same installed three release that provides `KTX2Loader`.
- **Lazy:** requested only when the first KTX2 asset is loaded. The production entry and the public routes never request them (`tests/e2e/assets-production.spec.js`).
- **Workers:** at most 2 transcoder workers, created by `KTX2Loader` on first transcode, terminated by `KTX2Loader.dispose()` when the renderer-bound service is disposed (renderer shutdown or replacement). Not terminated on context loss (the CPU-side transcoder does not depend on the GL context).

## 3. Fixtures

- `pattern.ktx2`: written by `scripts/generate-diagnostic-assets.mjs` from code (no external encoder): UASTC 4×4 solid-colour blocks (mode 8), 64×64, 7 mip levels, no supercompression, sRGB data format descriptor, four coloured quadrants (orange, lime, blue, light grey). 5,856 B. It is a genuine KTX2 / Basis Universal file, decoded by the official transcoder; it is not a representative compression of photographic content.
- `corrupted.ktx2`: the same file truncated inside its level data (3,513 B).

## 4. Browser evidence

`loading.spec.js` "GLB, external-dependency glTF and KTX2…":
- `facts`: `container: "KTX2"`, `transcodedTo` is a compressed GPU format (SwiftShader: **ASTC 4x4**; hardware GTX 1650 SUPER: see HARDWARE-GPU-AND-RESPONSIVE-VERIFICATION.md), `mipLevels: 7`, `colorSpace: "srgb"`, `roleColorSpaceMatches: true`, `transferBytes: 5856`;
- the transcoder `.js` and `.wasm` were requested from `/vendor/basis/`;
- **rendered output**: the plane carrying the KTX2 texture shows the four decoded quadrant colours in the renderer's drawing buffer (orange > blue by 40+, lime > blue by 40+, blue > red by 40+, grey channels within 40) — `evidence/01-glb-gltf-ktx2-rendered.jpg`.

"failures fall back safely": corrupted KTX2 → `decode` error → the PNG fallback is used, no page error.

## 5. Limitations

- Only UASTC was exercised; ETC1S files (smaller colour maps) are supported by the same transcoder but no ETC1S fixture was tested.
- Format selection depends on the GPU: verified on SwiftShader and one NVIDIA GPU only; mobile GPUs (ASTC / ETC2) not tested.
- Transcode time of large production textures not measured.
