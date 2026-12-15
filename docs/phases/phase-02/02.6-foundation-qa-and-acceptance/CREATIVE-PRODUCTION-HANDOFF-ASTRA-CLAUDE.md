# Phase 02.6 — Creative Production Handoff (Astra and Claude)

Documentation only. No creative asset was generated, chosen or approved in this phase, no external creative tool was contacted, and Phase 03 is **not authorized** by this document. Section numbers (00.x, §x) refer to `docs/design/ZERO-TO-V3-PHASE-00-MASTER-SPEC.md`, which always takes precedence over this summary.

## 1. Roles

| Role | Responsible for | Not responsible for |
|---|---|---|
| Project architect | phase planning, governance, technical review, acceptance preparation | final approval |
| Astra | creative direction, visual and material concepts, references, storyboards | runtime files, performance claims |
| Image generation tools | concept images, suitable texture or reference generation | production PBR materials, client or team imagery |
| Claude | implementation, 3D production or integration, shaders, optimization, verification | artistic approval, inventing content |
| Owner | final artistic and technical approval at every gate | — |

Neither Astra nor an image generation tool is assumed to be reachable from the coding environment. Their output arrives as files delivered by the owner, with provenance.

## 2. Approved decisions that bind the creative work

| Topic | Approved direction | Source |
|---|---|---|
| Creative direction | E, Hybrid Experience: Birth of Creation, Creative Multiverse, Creative Machine, Beyond Imagination, as one website | 00.1 |
| Personality | Cinematic Experimental Identity: dark futuristic scenes alternating with spacious editorial sections, thin grids, asymmetric composition | 00.3 |
| Brand identity | the original logo is preserved; this is not a rebrand; the pattern geometry derives from the real logo, never from KPR | 00.4 |
| Palette | Origin Black `#08090D`, Editorial White `#F5F4F0`, Signature Cobalt `#3155FF`, Dimension Violet `#A89AF5`, Creative Orange `#FF7548`, Energy Lime `#C9FF38`; client colours take precedence inside their own worlds | 00.4 |
| World | The Creative Dimension, with scene roles Origin, Hero, Work, Decode, Services, About, Contact | 00.6 |
| Signature object | The Living Zero, an original sculptural extension of the real logo | 00.6 |
| Hold interactions | Create persists after completion; Decode and Transform are temporary and restore on release | §6 |

All 17 decisions stay locked. Only the owner can change one, through a dated record in `docs/decisions/`.

## 3. Logo sources in the repository

| File | Observation |
|---|---|
| `client/public/Zero-To-logo-wos.svg` (1.8 KB), `client/public/Zero-To-logoWhite.svg` (1.8 KB) | compact vector outlines of the interlocking mark; the best available starting point for geometry |
| `client/public/Zero-To-logo.svg` (245 KB), `client/public/Zero-v.svg` (484 KB) | large SVG files; check whether they embed raster data before using them as geometry |
| `client/src/assets/Zero-To*.svg`, `Zero-To.png`, `Zero-To-_2_.webp` | older variants |

**Owner input required:** confirm which file is the official master, or supply the original vector. Nothing in the repository states this.

## 4. Artistic requirements by element

| Element | Required | Open (to be proposed and approved) |
|---|---|---|
| Living Zero | recognizable extension of the real logo; able to become core, interlocking structure, portal, fragments, particles and reconstructed forms; no primitive torus pair as final delivery (00.6) | the actual sculptural shape |
| Hold to Create | 1.6 s target: immediate response, about 0.4 s charge, 0.8 s transformation, 1.2 s activation, 1.6 s creation wave; early release reverses; the completed state persists; reveals real agency work; never blocks Explore Work (00.8) | the transformed composition |
| Origin Core | dark origin, energy and reconstruction role, used in intro and ending | shape, relation to the Living Zero |
| Portal and pattern | portal geometry for the fly-through (T03) and a logo-derived mask pattern (T02) | pattern construction |
| Chrome and glass | polished chrome and cobalt metal, refractive glass, liquid metal, wireframe and matte, with physically convincing reflections and controlled lighting (00.6) | material references, roughness ranges, tint |
| Hero environment | surreal cinematic architecture, foreground depth, calm camera drift, particles, reflections (00.8) | set design, light rig, environment map |
| Typography | layered type in front of and behind objects, always readable and semantic; candidates Space Grotesk, Archivo Black, Manrope, Inter, IBM Plex Mono, Bodoni Moda (00.5) | **unresolved:** final families, weights, character coverage and licence; the site currently uses system fonts |
| Mobile | reframed vertical composition, not a reduced desktop scene; thumb-friendly hold; safe areas (00.16) | portrait storyboards |

## 5. Technical constraints the creative work must respect

1. **One Canvas, one renderer, one WebGL context.** No second Canvas, no per-section renderer. Verified under 100 scene replacements (RESOURCE-STRESS-AND-DISPOSAL-REPORT.md).
2. **Hybrid Composition.** The headline is real DOM text. Its front copy is decorative and hidden from assistive technology. The silhouette is at present a circular CSS mask, exact only for sphere-like objects. A complex shape needs the prototype in PHASE-03-COMPLEX-GEOMETRY-SILHOUETTE-BRIEF.md **before** a composition depends on it.
3. **Progress-driven.** Every transformation must be expressible as a function of normalized progress 0–1 that runs backwards, stops anywhere and restarts. Baked one-way animation does not satisfy the hold or scroll contracts.
4. **Quality tiers change at run time.** A composition must remain recognizable at every tier, and the silhouette must not move when the variant changes.
5. **Every scene has a DOM-only presentation.** Context loss, unavailable WebGL and reduced motion all show readable content without the object.
6. **Contrast** over a live scene must be measured in the browser: 4.5:1 for ordinary text, 3:1 for large text and essential controls.

Formats, texture roles, variants, budgets and provenance are in PRODUCTION-ASSET-DELIVERY-CONTRACT.md.

## 6. Budgets that apply to the artwork (§11, engineering targets)

| Item | Target |
|---|---|
| Initial compressed shell | ≤ 400 KB (250 KB JS + CSS, 150 KB critical fonts, logo, poster) |
| Intro assets | about 500 KB additional |
| Hero engine and assets | about 1.5–3 MB additional |
| Project world / service world | about 1–2 MB / 0.5–1.5 MB on demand |
| Frame rate | about 60 FPS on a capable desktop, 30–60 FPS on mobile |

Today's engine chunk already uses part of the hero allowance (BUNDLE-AND-LAZY-LOADING-REGRESSION.md). Final cinematic performance is unknown until real scenes exist.

## 7. Browser review and owner gates

A Blender render or a generated image is never accepted as a delivered result. Each gate needs stills and video from the actual browser, on desktop and mobile compositions, with measured frame times, file sizes and the fallback states.

| Gate | Owner approves | Status value recorded |
|---|---|---|
| G1 direction | references, mood, shape concept | `concept` |
| G2 shape | Living Zero form, checked against the logo | `pending-review` |
| G3 material and light | look-development in the browser | `pending-review` |
| G4 production asset | technical checks and provenance complete | `pending-review` |
| G5 final | visual quality and performance in the browser | `approved` |

## 8. What must not happen

- No copied KPR assets, code, audio or patterns.
- No stock or generated image presented as agency, client or team material.
- No invented campaign content, metrics or claims.
- No asset without a recorded source, licence and owner.
