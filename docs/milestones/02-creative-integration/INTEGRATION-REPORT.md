# Integration report

The homepage now runs from the preloader to the end of the advertising street as one continuous scene, followed by the existing Work, About, Services and Contact sections.

## What was joined

| Step | Before | Now |
|---|---|---|
| Entrance to hero | The film ended in a provisional arrival world | It ends on a picture of the approved hero, which then continues live |
| Hero to street | Separate prototype with its own renderer, clock and page | Part of the `origin` scene, on the shared renderer, motion clock and page scroll |
| Header, side rail, menu, sound | Prototype markup | React components, linked to the real sections |
| After the street | Nothing | The site's own sections, with the site header |

The entrance's loader, corridor, camera and 2.00 to 5.50 s timing are unchanged.

## Foundation

| Area | State |
|---|---|
| Shared canvas and WebGL context | One of each through four visits to the homepage |
| Scene lifecycle, director, resource ownership | Used as they are |
| Motion scheduler | The only clock. No second loop, no scroll library |
| Assets, reference counting, disposal | Hero media leased through the registry; the rest owned by the scene and freed when it ends |
| Adaptive quality | The journey follows the current tier. In the two lowest tiers the ribbon film does not play |
| Context loss | Page length and scroll position are kept, and the same place returns |
| No WebGL 2 | The earlier DOM hero and all sections remain usable |
| Reduced motion | No film and no travel: one still picture for each stop |

Changes to shared files:

- `rendering/rendererConfig.ts`: the canvas now has a stencil buffer. The billboards and the book are windows into other scenes.
- `app/shell/AppShell.tsx`: reloading in the middle of a page now returns to the same place. Before, a page opened directly and then reloaded went to the top.
- `features/hero/HeroSection.tsx`: reserves the journey's height while its code loads.

## Defects found and fixed while joining

| Defect | Fix |
|---|---|
| Page froze about 2.2 s after the hero appeared (also in the prototype) | Book and worlds are prepared one step per frame. Longest pause after arrival is now 65 ms |
| 466 ms stall when the header first appeared during the film | The controls are laid out from the start, invisible until arrival |
| Buttons in the menu did nothing when clicked: the ribbons' drag captured the pointer | The scene only reacts to presses on its own picture |
| Mirrored edges and reversed text while the camera rolls towards the hero | Picture zoom follows the roll; the floor's reflection is turned correctly |
| Reload in the middle of the journey returned to the top | See `AppShell.tsx` above |
| Sound button at the top on phones | Placed as in the prototype |

## Not changed

Backend, APIs, database configuration, `old-zeroto`, legacy workspace, Master Specification, dependencies, original media and the prototype folders. No scene was redesigned and no artwork was generated.

## Conflicts reported

- **Hold to Create** is a locked decision for the hero, but the approved hero has none. It existed only in the arrival that the hero replaced. Nothing was invented; the owner decides.
- **THE MANIFESTO IN MOTION** spread and the blue hall were replaced by the Manifesto page in V24. They stay at `/?ending=hall`.
- **PROCESS** in the approved header has no section to open. It is shown disabled.
- **Restaurants** has no source anywhere.
