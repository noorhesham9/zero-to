# Performance report

Measured on 2026-12-26 on the owner's computer (GTX 1650 SUPER, desktop Chrome). Other work was running on the computer at the time. No physical phone was measured.

## First download of any page

| | JS + CSS, gzip level 9 |
|---|---:|
| Accepted baseline | 93.56 kB |
| After the entrance (Milestone 01) | 94.044 kB |
| **Now** | **94.17 kB** (+0.65 % against the baseline) |
| Review threshold / hard budget | +5 % / 250 kB |

The baseline file was not changed. No forbidden package is in the first download and there is one copy of three.js.

## Code loaded only by the homepage

| Chunk | gzip level 9 |
|---|---:|
| Entrance page and GSAP | 38.50 kB |
| Scene: entrance and journey | 87.24 kB |
| three.js, React Three Fiber, quality | 197.81 kB |
| Renderer runtime | 6.58 kB |
| Texture, model and image loaders | 40.16 kB |

## Transfer on the homepage, empty cache

| | Desktop 1440 × 900 | Phone 390 × 844 |
|---|---:|---:|
| JavaScript and CSS | 0.48 MB | 0.48 MB |
| Pictures | 8.51 MB | 8.06 MB |
| Models | 15.47 MB | 15.22 MB |
| Ribbon film | 0.10 MB | 0.10 MB |
| **Whole journey** | **24.59 MB** | **23.88 MB** |
| Received by the time the hero is live | 9.60 MB | 15.09 MB |

The loader waits only for the entrance and the hero. Everything else arrives behind the film and the hero, so on a fast connection part of it is already there when the hero goes live.

**This is heavy for a mobile connection.** Models are uncompressed geometry; Meshopt or Draco are not yet accepted in the Foundation. See [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).

## Time until everything the loader needs is ready

| Connection | Milestone 01 | Now, desktop | Now, phone size |
|---|---:|---:|---:|
| Cached | 0.9 to 1.1 s | 1.9 s | 1.8 s |
| 550 kB/s, 40 ms | 4.9 to 5.0 s | 8.0 s | 7.8 s |
| 240 kB/s, 90 ms | 10.1 to 10.5 s | 16.2 s | 15.9 s |

**This is a regression** of about 3 s and 6 s on slow connections. The hero's own artwork (about 1.3 MB) now has to be ready before the film, because the film ends on it. The film itself still takes 3.51 s.

## Smoothness

| Check | Result |
|---|---|
| 14 s ride through the journey, production build, 1440 × 900 | 74.9 fps, longest frame 40 ms |
| Same ride backwards | 74.9 fps, longest frame 27 ms |
| Longest blocked time after the hero appears | 65 ms desktop, 55 ms phone size |
| Entrance film | No frame gap above 67 ms |
| Prototype on a similar ride, development server | 73.5 fps, gaps up to 347 ms |

The screen runs at 75 Hz, so 75 fps is the ceiling.

## Memory

| Check | Result |
|---|---|
| JavaScript heap after the whole journey | 14 MB |
| WebGL objects with the journey loaded | 68 textures, about 534 buffers, 6 framebuffers, 148 programs |
| After leaving the homepage | 4 textures, 0 buffers, 3 framebuffers, 0 programs |
| After four visits | Same numbers: nothing accumulates |
| Contexts and canvases | 1 and 1 throughout |
| Films playing in the street | 0 |

GPU memory in bytes is not available to a page and was not measured.
