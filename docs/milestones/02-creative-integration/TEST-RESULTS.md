# Test results

Run on 2026-12-26 against the integrated code.

| Check | Result |
|---|---|
| ESLint, TypeScript | 0 errors |
| Unit tests | 334 passed, 17 files |
| Production build | Passed |
| Bundle analysis | Passed, +0.65 % against the baseline |
| Browser tests, all default projects (desktop, mobile, rendering, motion, assets, WebGL off, strict mode) | 251 tests: 236 pass, 15 skipped by their own project rules |
| `verify-entrance.mjs`, real GPU | Passed: six loads, cache, session, skip, retry, reduced motion, context loss and return, DOM fallback, disposal, quality |
| `verify-journey.mjs`, real GPU | 12 of 12 passed |
| Fresh clone: `npm ci`, types, lint, unit tests, build | Passed |
| Fresh clone: billboards and context recovery on the real GPU | Passed |

In the full browser run two tests failed. Both assumed that the homepage has no 3D scene. They were corrected and passed on their own together with the rest of their files (11 passed); the full run was not repeated.

## Before the integration

On the unmodified `ec38a41`, the desktop and mobile browser projects gave 27 passed, 56 failed and 15 skipped. The failures were tests written for the homepage before the entrance existed. The same projects now have no failure.

**What changed in the tests:** the general page tests now run with WebGL 2 switched off, so they test the complete DOM site. The scene is tested by the Foundation projects and the two `verify` scripts. Checks for a dormant renderer and a single script now apply to the routes that have no scene.

## What `verify-journey.mjs` covers

| Part | Checks |
|---|---|
| `sweep` | Every painted frame forward and back; nothing black; pace |
| `interruptions` | Forty random jumps, same picture afterwards; taking a ride back by hand; leaving in the middle of one |
| `stops` | The Scroll button to the end and on to Work |
| `billboards` | Opening by click, closing with Escape, opening from the menu with the keyboard |
| `visits` | Four visits to and from another page; one context; everything released |
| `cancelled` | Leaving while files are still loading |
| `recovery` | Losing and regaining the graphics context in the farm |
| `resize` | Four window sizes and back; reload in the middle |
| `hero` | Ribbon hover and drag, pause and resume, sound, film stops off screen, menu focus |
| `reduced` | Reduced motion: still, distinct pictures |
| `phone` | Touch, menu, links, no sideways scroll |
| `hall` | The earlier ending |

## Not run

- The Foundation's long soak and stability campaigns. The Foundation's code did not change, apart from the stencil setting.
- The Foundation's opt-in `ZT_HARDWARE_GPU` smoke tests, which open windows on the owner's desktop. The two `verify` scripts cover the real GPU.
- Safari, Firefox, physical devices, screen readers.
