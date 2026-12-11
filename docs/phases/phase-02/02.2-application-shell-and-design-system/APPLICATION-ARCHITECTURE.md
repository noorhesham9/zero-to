# Phase 02.2 — Application Architecture

## 1. Final directory structure (`client/src`)

```
main.tsx                      entry: global styles + <RouterProvider>
app/
  router.tsx                  createBrowserRouter route tree (layout route = AppShell)
  routing/routes.ts           route registry: paths, section anchors, per-route metadata
  routing/navigation.ts       primary navigation items (HOME, WORK, SERVICES, ABOUT, CONTACT)
  shell/AppShell.tsx          persistent shell (layers, header, <main>, footer, focus, scroll)
  shell/SceneHost.tsx         empty future scene mount boundary (no canvas)
  shell/SiteHeader.tsx        logo, desktop navigation, mobile menu (native modal <dialog>)
  shell/SiteFooter.tsx        copyright, verified social links, back to top
  shell/RouteError.tsx        last-resort error view (unexpected render errors only)
components/
  accessibility/SkipLink.tsx, RouteFocus.tsx, useDocumentMeta.ts
  ui/ModalDialog.tsx          native <dialog> wrapper: showModal, focus return, scroll lock
  ui/Pill.tsx                 PillLink / PillButton (primary, secondary)
  ui/primitives.tsx           EditorialLink, IconButton, Container, SectionHeading, StatusMessage
content/
  contracts.ts                typed content model (Project, Service, AgencyContent, Review…)
  projects.ts services.ts agency.ts   verified retained content with provenance
features/
  home/HomePage.tsx           hero → work → about (+philosophy) → services → contact
  hero/ work/ about/ services/ contact/   homepage sections
  work/WorkArchivePage.tsx, work/ProjectPage.tsx   /work and /work/:slug
  not-found/NotFoundPage.tsx
  specimen/                   development-only design-system specimen (excluded from production)
lib/useNearViewport.ts        IntersectionObserver hook for lazy artwork
styles/
  tokens.css foundations.css components.css shell.css sections.css
```

Removed (with `git rm`): `App.jsx`, `main.jsx`, `index.css`, `components/{header,home,LatestProjects,aboutUs,OurPhilosophy,Servecies,contactUS,footer}`. Their behaviour and content were moved into the typed modules above. The unused legacy images in `src/assets` (logo variants, stock photos) were left untouched; they are not imported.

## 2. Module responsibilities and dependency direction

`features → components, content, app/routing, lib` · `app/shell → components, app/routing` · `content → nothing` (except artwork imports) · `components → nothing app-specific`.

- **content/** holds data only: no JSX, no styling. Presentation reads it through typed exports.
- **app/routing/** is the single source for paths, anchors, titles and descriptions. Components never hard-code `/work/...` strings.
- **features/** own presentation per page or section and may compose `components/ui`.
- **styles/** are global, token-driven stylesheets. There is no CSS-in-JS and no new styling dependency.

## 3. Shell persistence

`AppShell` is the layout route of the single data router. React Router keeps a layout route mounted while its children change, so the header, footer, scene host, skip link, focus manager and scroll restoration are created once per page load. Only the `<Outlet />` inside `<main id="main">` changes. The e2e test *"the shell persists across route changes"* marks the header DOM node, navigates `/ → /work → /work/monstel` and checks that the same node, with its marker, is still there.

## 4. Provider boundaries

There is exactly one provider: `RouterProvider`. No global state store, context provider, theme provider or experience store was added. Themes are scoped with `data-theme` attributes in the DOM, not with React state (see DESIGN-TOKEN-SPECIFICATION.md). Zustand stays installed but unused, as the Phase 02.2 boundary requires.

## 5. Content / presentation separation

Every visible campaign, service, about, philosophy and social string comes from `content/*.ts`, typed by `content/contracts.ts`. Each item carries `provenance.source` and a `review` with `approvedForPublicV3: false` and open-question `flags`. See CONTENT-CONTRACTS-AND-PROVENANCE.md.

## 6. Future engine integration points (not implemented)

| Future need | Prepared boundary | Phase |
|---|---|---|
| Persistent shared Canvas | `#scene-host` (`SceneHost.tsx`): fixed, behind content, `pointer-events: none`, `aria-hidden` | 02.3 |
| Scene lifecycle and registration | none yet. Route components are plain React, so a scene registry can subscribe to `useLocation()` without restructuring | 02.3 |
| Scroll orchestration | native document scrolling only; `ScrollRestoration` with a custom key | 02.4 / 05 |
| Hold interactions (Create persists; Decode and Transform are temporary) | not implemented. The project page shows no hold affordance (e2e checks that "hold to decode" is absent) | later phases |
| Theme per scene | `[data-theme]` and `[data-accent]` scopes on any element | 03+ |

## 7. Architectural decisions and alternatives

| Decision | Alternatives considered | Reason |
|---|---|---|
| `createBrowserRouter` (data router) with one layout route | declarative `<BrowserRouter>`; hash routing | Needed for `ScrollRestoration`, keeps the shell mounted, and gives clean URLs. Hash routing would make clean section anchors and future SEO harder. |
| Eager route modules (no `lazy`) | route-level `lazy()` per page | All routes together add only a few kB. Splitting would add a request to every first visit of `/work` or `/work/:slug` for no measurable gain (PERFORMANCE-AND-BUNDLE-REPORT.md). The dev-only specimen *is* lazy. |
| Native `<dialog>.showModal()` for menu and showreel | custom focus trap, a dialog library | Top-layer rendering, inert background and Escape handling are native; no new dependency. |
| CSS custom properties for tokens and themes | CSS-in-JS, Tailwind, a theme context | No runtime cost, no new dependency, scoping works on any subtree for future scenes. |
| Sections on `/` plus separate project routes | one route per section | Keeps the original single-page reading order and anchors (`/#services`) while adding addressable project pages. |
| Unknown slug renders NotFound inside the shell | redirect to `/work` | A redirect would hide broken links; the URL stays as typed. |

## 8. What is intentionally not built

No Canvas, no three / R3F / Drei / GSAP import, no WebGL context, no capability detection, no scene registry, no experience store, no scroll orchestration, no hold interactions, no intro, no audio, no cinematic transitions, no final typography. These belong to Phase 02.3 and later.
