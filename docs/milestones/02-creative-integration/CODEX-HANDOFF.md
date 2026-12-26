# Engineering handoff

From now on, creative iterations go directly into this application on `main`, after the owner approves them. The prototype in the engine-02 worktree is a reference, not a place for new work.

Read `AGENTS.md`, the Master Specification and `docs/decisions/` first.

## Run it

    cd client
    npm ci
    npm run dev                          # http://localhost:5173
    npm run check                        # lint, types, unit tests, build
    npm run test:e2e                     # browser tests, software rendering
    npm run analyze:bundle
    npm run build
    node scripts/verify-entrance.mjs     # real GPU, installed Chrome, about 4 minutes
    node scripts/verify-journey.mjs      # real GPU; add names to run parts: sweep,hero,visits

The entrance plays once per tab session (session key `zero-to:00a:seen`). Open a new private window to see it again.

## Order of the homepage

One scene, `origin`, draws everything down to the end of the street. The page's own scroll is the only input; every picture is a function of it, so it can stop or reverse anywhere.

Scroll is counted in lengths of the first opening. The journey is 4.21 lengths long, 540 svh each.

| Scroll | Scene | Module in `client/src/experience/` |
|---|---|---|
| Before scrolling | Preloader and corridor, 2.00 to 5.50 s | `entrance/` |
| 0 | Hero | `journey/hero.js`, `paper.js`, `media.js`, `core.js` |
| 0 to 0.37 | Hero becomes a print on the first spread | `journey/book.js`, `pages.js` |
| 0.37 to 0.62 | Page turn, Manifesto page | `journey/book.js` |
| 0.645 to 0.925 | Pull back from the book to the billboard | `journey/route.js`, `cover.js` |
| 0.925 to 1.36 | Billboard to the whole street | `journey/street.js` |
| 1.36 to 3.97 | Gym, farm, Solarium, interior; one visit is 0.64 long | `journey/ads.js`, `visits.js`, `worlds.js` |
| 3.97 to 4.21 | Back to the whole street, boards dark | `journey/route.js` |
| After | Work, About, Services, Contact | `features/` |

`/?ending=hall` ends in the earlier blue hall (`journey/studio.js`, `zero.js`) instead of the street.

## How it is put together

| Part | Role |
|---|---|
| `entrance/scene.tsx` | The scene module. Prepares entrance and journey together, draws one or the other, frees the entrance once it has played |
| `entrance/destination.js` | The settled hero, rendered once, standing beyond the corridor's last sheet. That is why the film ends on the picture the hero continues from |
| `entrance/Entrance.tsx` | The page around it: loader, skip, retry, journey height, fallback hero |
| `entrance/intro.ts` | Who skips the film: repeat visits, reduced motion, `#hash` links, a restored scroll position |
| `journey/journey.js` | Lifecycle: loading, clock, input, drawing, disposal |
| `journey/stage.ts` | Small store between the scene and the DOM controls |
| `journey/Hud.tsx`, `hud.css`, `tone.ts` | Header, side rail, menu, scroll and sound controls |
| `journey/travel.js` | Guided rides from the Scroll button and menu; any input by hand takes over |
| `journey/doors.js` | Opening a billboard by click, closing it with Escape or by scrolling |
| `journey/input.js` | Hover, drag and momentum of the hero ribbons |
| `journey/length.ts` | Length of the page, known before the scene has loaded. A unit test keeps it equal to `route.js` |

- **Renderer and clock.** The journey uses the Foundation's renderer through React Three Fiber and the Foundation's motion scheduler. It never creates a context, a `requestAnimationFrame` loop or a scroll library.
- **Stencil.** The canvas has a stencil buffer (`rendering/rendererConfig.ts`): billboards and book are windows onto other scenes.
- **Assets.** `media.js` registers the hero's files with the asset registry and leases them. Book, street and world files are owned by the journey's `ResourceScope`.
- **Warm-up.** The book and worlds are uploaded and compiled one step per frame behind the hero. Do not turn this back into one block: it froze the page for about two seconds.
- **Shaders.** Inline in the module of each surface: paper in `paper.js` and `pages.js`, wet ground and lamps in `street.js`, world light mixing in `worlds.js`.
- **Cameras.** `route.js` holds the path as stations. `visits.js` holds each way in and out. `entrance/camera.js` is frozen with the 2.00 to 5.50 s interval.
- **Responsive.** Wider than tall and taller than wide have their own artwork, street model and camera stations. `layoutFor` in `book.js` and `fit` in `route.js` handle the sizes between.

## Structure of a brand world

1. `ads.js` builds the billboard and its opening.
2. `worlds.js` builds what is behind it from `media/street/worlds/world<n>.glb` and its light pictures. It is drawn only through its opening until the camera has passed.
3. `visits.js` sets the way in and out, and the lights on the way.
4. `route.js` lists the stop in `STOPS`; `journey.js` lists the name in `WORLDS`; `Hud.tsx` has the menu entry.

A fifth world needs all four, a longer `TOUR`, and the new number in `length.ts`.

## Safe places to extend

- A world's look: its entry in `worlds.js` and its files.
- Poster pictures: `media/street/worlds/poster-*.webp`.
- Timing of a visit: `visits.js`.
- Sections after the journey: `client/src/features/`.

Change with care: `entrance/camera.js` and `timing`, `journey/route.js`, anything in `rendering/`, `motion/` and `assets/`.

## Open decisions

1. Final visual approval of the street and worlds.
2. Where *Hold to Create* goes, or an amendment to that locked decision.
3. Permission of clients to show their material on a public site.
4. The new Gym direction and a Restaurants world.
5. What PROCESS in the header should open. It is shown disabled.
6. Any deployment.

## Git

The integration is on `main`, after `ec38a41`. To undo it, use `git revert`. Local recovery tags and external backups are described in [BACKUP-AND-RECOVERY.md](BACKUP-AND-RECOVERY.md).
