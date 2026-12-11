# ZERO-TO V3 — Phase 01 Implementation Risks

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

Contents:

1. Frontend subsystem classification
2. Existing 3D and animation capability
3. Future asset gap analysis
4. Backend and contact system
5. Deployment and infrastructure
6. Performance baseline and risks
7. Mobile, accessibility and SEO
8. Technical architecture gap analysis
9. Roadmap dependencies
10. Risk register
11. Testing limitations
12. Recommendations for Phase 02

## 1. Frontend subsystem classification

Classification: KEEP, EXTEND, REPLACE IN V3, CREATE NEW, UNKNOWN.

| Subsystem | Committed `main` (HEAD) | Uncommitted redesign | Classification | Evidence |
|---|---|---|---|---|
| Build system | Vite 6.3.5, `@vitejs/plugin-react` | Same | KEEP | `client/package.json`, installed versions |
| Entry | `main.jsx` → `App.jsx` in `StrictMode` | Same | KEEP | `client/src/main.jsx:1-10` |
| Application shell | Swiper vertical slides | Semantic `<main>`, skip link | REPLACE IN V3 (Swiper); EXTEND (semantic shell) | HEAD `App.jsx:94-154`; WT `App.jsx:9-24` |
| Routing | None (router installed, unused) | Hash anchors | CREATE NEW | Import scan |
| Global state | Local `useState` | Local | CREATE NEW | Import scan |
| Loading screen | `Loading.jsx` (quotes, `window.load`) | Removed | REPLACE IN V3 | HEAD `App.jsx:40,86`; `Loading.jsx:3-39` |
| Intro | framer-motion rings and zoom, 4.5 s delay, 8.3 s removal | Removed | REPLACE IN V3 (Birth of ZERO) | HEAD `intro.jsx:30,62,82` |
| Hero | Autoplay video + 70 bubbles at 16 ms | CSS-variable scroll scene with adaptive still mode | REPLACE IN V3; KEEP the adaptive-gating pattern | HEAD `Home.jsx:76-93`, `BubblesScreenSaver.jsx:22,62,87`; WT `Home.jsx:6-77` |
| Projects | Two synced Swipers, 5 s autoplay, dead "Rest Of Projects" button | Lazy IntersectionObserver card stack | REPLACE IN V3 | HEAD `LatestProjects.jsx:185-186,305`; WT `LatestProjects.jsx:7-20` |
| Services | MUI cards | `<details>` disclosures | REPLACE IN V3; KEEP the accessible no-hold fallback idea | WT `Services.jsx:15-20` |
| About / Philosophy | MUI + framer animated headings | Static editorial text | REPLACE IN V3; KEEP original copy | HEAD `AboutUs.jsx`, `OurPhilosophy.jsx` |
| Contact form | Formik + Yup + axios; errors swallowed; reset before response | Native form, double-submit guard, reset on success, `role="status"` | EXTEND the redesign implementation | HEAD `ContactUs.jsx:46-69`; WT `ContactUs.jsx:5-37,55` |
| Header / navigation | Custom menu with animated stars, slide pagination | Accessible toggle (Escape, outside click, `aria-expanded`, `aria-controls`) | EXTEND | WT `Header.jsx:9-41` |
| Footer | Social links, `#` placeholders | Social links, back to top | EXTEND | WT `Footer.jsx:1-14` |
| Styling | Mixed CSS, compiled SCSS (`header.css` + `header.scss` + `.map` all committed), MUI `sx` | Single tokenised `index.css`, local fonts | CREATE NEW tokens; reuse redesign conventions | WT `index.css:1-40` |
| Responsive | Swiper slides; some mobile sizes hide service text (HISTORICAL, redesign README) | Breakpoints 820, 640 px; short-screen still mode | EXTEND | WT `index.css:168,174,216` |
| Asset loading | Eager backgrounds and video | Lazy images, preload of hero image, on-demand video | EXTEND | WT `index.html:10-11`, `LatestProjects.jsx:31` |
| Error boundaries / fallbacks | None | None | CREATE NEW | Source scan |

Startup-to-submission trace (committed baseline): `index.html` loads Google Fonts → `main.jsx` → `App.jsx` waits for `window.load`, shows Loading and Intro, mounts all six Swiper slides → user navigates by wheel, swipe or pagination (1.1 s per slide) → Contact slide submits through Formik and axios to the production API → errors are swallowed and the form resets regardless of the result.

## 2. Existing 3D and animation capability

| Capability | Exists | Technology | Location | Category | V3 reuse |
|---|---|---|---|---|---|
| Three.js / React Three Fiber / WebGL | No | — | — | — | Create new |
| Canvas rendering | Commented out only | 2D canvas spotlight over video | HEAD `Home.jsx:8-60` (comments) | Ordinary 2D | None |
| Custom shaders / GLSL | No | — | — | — | Create new |
| 3D models | No | — | — | — | Create new |
| Camera controllers | No | — | — | — | Create new |
| Particle systems | Yes (DOM) | React state + `setInterval(16 ms)` on 70 DOM nodes | HEAD `BubblesScreenSaver.jsx` | Ordinary 2D | None (performance cost) |
| GSAP timelines | No | — | — | — | Create new |
| Scroll-linked animation | Yes | rAF + CSS custom property `--progress` | WT `Home.jsx:25-41`, `index.css:79-87` | CSS 3D transforms / 2.5D on a pre-rendered image | Pattern reusable; visuals replaced |
| Image transformation effects | Yes | CSS `perspective`, `rotateY`, `scale` | WT `index.css:85`; HEAD `intro.css:13` | CSS 3D transforms | Pattern only |
| Pointer interactions | Minimal | Bubble click; menu dismiss on `pointerdown` | HEAD `BubblesScreenSaver.jsx:108`; WT `Header.jsx:15` | Ordinary 2D | None |
| Hold interactions | **No** | — | — | — | Create new (three behaviours) |
| Custom cursor | No | — | — | — | Create new |
| Transition system | Swiper slide transitions; framer `AnimatePresence` | — | HEAD | Ordinary 2D | Replace |
| Mobile-specific motion logic | Yes (redesign) | Still mode for reduced motion, Save-Data, ≤ 2 GB memory, ≤ 2 cores, short screens | WT `Home.jsx:16,43` | Adaptive gating | **KEEP the pattern** for the Quality Engine |

The redesign's hero is a rotating, scaling pre-rendered image. It is **not** a real-time 3D scene.

### Feasibility assessment

| Capability | Feasibility | Existing base | Main dependency |
|---|---|---|---|
| The Living Zero | Feasible, new work | Vector logo path data | Confirmed vector master; 3D production (Phase 03) |
| Cinematic intro | Feasible, new work | None | Living Zero asset; real loading progress from an asset manager |
| Hero environment | Feasible, new work | None | Environment assets, materials, lighting |
| Eight transition types | Feasible, new work | CSS scroll-variable pattern only | Transition engine on GSAP + R3F |
| Temporary Decode | Feasible, new work | None | Hold primitive (temporary mode); verified campaign layers |
| Temporary Transform | Feasible, new work | None | Hold primitive (temporary mode); service assets |
| Persistent shared Canvas | Feasible with R3F 8 on React 18 (INFERRED) | None | Scene registration contract |
| Adaptive rendering | Feasible | Redesign's device and motion gating | Quality tiers, measured frame time |
| Mobile-native compositions | Feasible | Redesign breakpoints | Mobile art direction (Phase 12) |

## 3. Future asset gap analysis

| Required asset | Existing evidence | Readiness | Missing work | Future phase | Priority |
|---|---|---|---|---|---|
| **Brand and signature** | | | | | |
| Original logo | `client/public/Zero-To-logoWhite.svg`, `Zero-To-logo-wos.svg` (vector); raster masters in `src/assets` | PARTIAL | Confirm master file, colours, clear-space rules | 03 | Critical |
| Living Zero | None (AI sculpture is not eligible) | MISSING | Model derived from the vector logo geometry | 03 | Critical |
| Origin Core | None | MISSING | Design and model | 03 | High |
| Portal geometry | None | MISSING | Design and model | 03 | High |
| Brand geometric pattern | None | MISSING | Derive from logo geometry | 03 | Medium |
| Particle system | DOM bubbles only (not reusable) | MISSING | GPU particle system | 03–04 | High |
| **Hero** | | | | | |
| Environment geometry | None | MISSING | Model | 04 | High |
| Background architecture | None | MISSING | Model | 04 | High |
| Foreground depth elements | None | MISSING | Model / 2.5D layers | 04 | Medium |
| Chrome materials | None | MISSING | Material authoring | 03 | High |
| Glass materials | None | MISSING | Material authoring | 03 | High |
| Lighting rig | None | MISSING | Lighting design | 04 | High |
| Environment maps | None | MISSING | HDR or generated environment (licensed or original) | 03–04 | High |
| Mobile composition | Redesign mobile breakpoints only | MISSING | Mobile art direction | 04 / 12 | High |
| Poster fallback | None | MISSING | Rendered posters per breakpoint | 04 | High |
| **Campaigns** | | | | | |
| Original Royal Tower materials | `project1.jpeg` 1600² (+ derivatives) | PARTIAL | Layered sources, specs | 06 | High |
| Original Aghnam Aldera materials | `project2aghnam.jpeg` 1600² | PARTIAL | Same | 06 | High |
| Original Efreshha w Farfeshha materials | `project3.jpeg` 2560²; legacy-branch replacement image | PARTIAL | Same; choose the preferred image | 06 | High |
| Original Monstel materials | `project4.jpeg` 1600² | PARTIAL | Same | 06 | High |
| Campaign-specific 3D elements | None | MISSING | Per-campaign design | 06 | Medium |
| Verified Decode layers | None | NEEDS OWNER INPUT | Source layers from the owner | 06 | High |
| Case-study imagery | None | NEEDS OWNER INPUT | Owner material | 06 | Medium |
| Project covers | 760² thumbnails | PARTIAL | High-resolution covers per breakpoint | 06 | Medium |
| **Services** | | | | | |
| Web Development assembly | Icon only | MISSING | 3D assembly | 07 | Medium |
| Branding geometry | Icon only | MISSING | Morph geometry | 07 | Medium |
| Social Media content network | Icon only | MISSING | Layer system and real content | 07 | Medium |
| Creative organic sculpture | Icon only | MISSING | Sculpture | 07 | Medium |
| Media lens and camera | Icon only | MISSING | Model | 07 | Medium |
| Marketing network geometry | Icon only | MISSING | Model | 07 | Medium |
| **About and ending** | | | | | |
| Authentic team or studio assets | None | NEEDS OWNER INPUT | Photography | 08 | High |
| Creative Wall content | Four campaign artworks | PARTIAL | More real work | 08 | Medium |
| Philosophy compositions | Original text only | PARTIAL | Typographic compositions | 08 | Medium |
| Partnership sculpture pair | None | MISSING | Model | 08 | Medium |
| Final portal | None | MISSING | Model | 09 | Medium |
| Energy Core | None | MISSING | Model | 09 | Medium |
| **Audio** | | | | | |
| Brand signature (Sound of Zero) | None | MISSING | Original composition | 11 | Medium |
| Scene ambience | None | MISSING | Original or licensed | 11 | Medium |
| Optional music layers | None | MISSING | Original or licensed | 11 | Low |
| Eight transition sound families | None | MISSING | Sound design | 11 | Medium |
| Hold charging sounds | None | MISSING | Sound design | 11 | Medium |
| Impact sounds | None | MISSING | Sound design | 11 | Low |
| Restoration sounds | None | MISSING | Sound design | 11 | Medium |
| Selective UI sounds | None | MISSING | Sound design | 11 | Low |
| Contact success sound | None | MISSING | Sound design | 11 | Low |
| **Fallbacks** | | | | | |
| Responsive posters | None | MISSING | Render per scene | 04–13 | High |
| 2.5D layers | None | MISSING | Layer exports | 04–13 | High |
| Reduced-motion compositions | Redesign still mode (pattern only) | PARTIAL | Per-scene static compositions | 13 | High |
| Optimized geometry | None | MISSING | LODs, compression | 13 | High |
| Optimized textures | None | MISSING | KTX2 / WebP pipeline | 13 | High |

## 4. Backend and contact system

### 4.1 Contact flow (VERIFIED, static)

| Step | Implementation | Evidence |
|---|---|---|
| Frontend form (HEAD) | Formik + Yup: name required, email required, phone matches pattern, message required | HEAD `ContactUs.jsx:32-40` |
| Frontend form (redesign) | Native inputs: name 3–50, email, phone pattern `(0\|\+20)1[0125][0-9]{8}`, message 3–500 | WT `ContactUs.jsx:49-53` |
| API client (HEAD) | `axios.post("https://zero-to.vercel.app/Api/v1/sendMessage", …)`, `.catch(() => {})`, `resetForm()` before the response | HEAD `ContactUs.jsx:46-69` |
| API client (redesign) | `fetch(VITE_CONTACT_ENDPOINT or production URL)`, JSON body, checks `response.ok && data.status === "success"` | WT `ContactUs.jsx:3,18-26` |
| Serverless entry | `mongoose.connect(process.env.CONN_STR, { dbName })` once, cached, then `app(req, res)`; any thrown error → 500 `{"message":"Internal Server Error"}` | `Server/api/index.js:6-23` |
| Database name | `CircleEye_Production` if `NODE_ENV === "production"`, else `CircleEye_Dev` | `Server/api/index.js:10-13`; `Server/server.js:7-11` |
| Routing | All paths → `api/index.js` | `Server/vercel.json` |
| Middleware | `express.json()`, `express.static("./public")` (no `Server/public` folder exists), CORS allowlist | `Server/app.js:10-29` |
| Route | `POST /Api/v1/sendMessage` | `Server/app.js:34` |
| Validation | Required name, email, message; strings; name 3–50; message 3–500; phone 10–15 characters; email regex `^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$`; phone regex `^(\+20\|0)1[0-2,5]{1}[0-9]{8}$`; missing phone → `"NOT PROVIDED"` | `Server/app.js:36-120` |
| Email transport | Nodemailer `service: "gmail"`, from and to `emailforEmail`, subject "Message from user: {name}", plain text body | `Server/utils/email.js:3-33` |
| Persistence | `Message.create({ name, email, phoneNumber, message })` after the email succeeds; schema with timestamps | `Server/app.js:133-138`; `Server/Models/mesagesModel.js` |
| Response | 201 `{status: "success", data, message}`; 400 on validation; 500 if email fails; catch-all 400 with `error.message` | `Server/app.js:126-151` |
| Other routes | `GET /` and `GET /Api/v1` return a welcome JSON; other `/Api/v1/*` → 404 | `Server/app.js:31-33,153-162` |
| Rate limiting, spam protection, logging | None (morgan installed but not used) | Source scan |

Environment variables (names only; no values read; no `config.env` exists locally): `CONN_STR`, `NODE_ENV`, `emailforEmail`, `passwordforemail`, `PORT` (server), `VITE_CONTACT_ENDPOINT` (redesign frontend).

### 4.2 Defects found by static inspection

| # | Defect | Evidence | Effect |
|---|---|---|---|
| B1 | Email regex allows only 2–3 letter top-level domains | `Server/app.js` email regex; `mesagesModel.js:14` | Valid addresses such as `name@company.agency`, `.info`, `.studio` are rejected |
| B2 | Email sent before the database save | `Server/app.js:122-138` | If the save fails, the client gets 400 although the email was sent; users retry and create duplicates |
| B3 | Unexpected errors return 400 with the raw `error.message` | `Server/app.js:145-150` | Internal error text exposed to the client; wrong status class |
| B4 | CORS rejection throws `Error` | `Server/app.js:20-25` | Disallowed origins get Express's default 500 HTML, not a clear 403 |
| B5 | No rate limiting or spam protection | Source scan | Abuse can flood the agency inbox and database |
| B6 | Staging cannot be separated from production by configuration alone | `api/index.js:9-13`, `utils/email.js:10-18` | A staging frontend pointed at this API writes to the production database and emails the real inbox |
| B7 | Database names `CircleEye_*` | `api/index.js:12-13` | Suggests reuse from another project; risk of mixing data |
| B8 | Error message references a phone number that does not exist on the site | `utils/email.js:30` | Misleading user guidance |
| B9 | HEAD frontend swallows errors and resets before the response | HEAD `ContactUs.jsx:68-69` | Users can believe a failed submission succeeded (fixed in the redesign) |

### 4.3 Historical and current HTTP 500

| Evidence | Label |
|---|---|
| Previous session: `POST /Api/v1/sendMessage` returned 500 | HISTORICAL |
| Redesign README: `GET /Api/v1` returned 500 twice | HISTORICAL |
| This audit: `GET /` and `GET /Api/v1` return 500 with body `{"message":"Internal Server Error"}` | MEASURED NOW |
| That body is produced only by `Server/api/index.js:20-22`; Express routes return different bodies | VERIFIED |
| Root cause is inside `mongoose.connect` (missing or invalid `CONN_STR`, Atlas network access list, paused or deleted cluster, rotated credentials) | INFERRED |
| Confirmation via runtime logs | NOT VERIFIED — REQUIRES SEPARATE AUTHORIZATION (team `zero-tos-projects` inaccessible) |

This audit does not claim the issue is fixed and does not claim a specific cause.

### 4.4 Backward-compatible support for the new optional fields (analysis only)

| Layer | Required change |
|---|---|
| Request contract | Add optional `services` (array of strings) and `budget` (string). Older clients that omit them must keep working. |
| Validation | `services`: array, maximum 6 items, each from an allowlist of service identifiers matching the six approved services. `budget`: one value from an owner-approved list of ranges. Reject unknown values with 400. |
| Persistence | Add `services: [String]` (default `[]`) and `budget: String` (default `"NOT PROVIDED"`) to the schema. Existing documents stay valid. |
| Email formatting | Add "Interested services" and "Budget" lines to the plain-text body, with "Not provided" when absent. |
| Frontend | Multi-select for services and a select for budget, both optional; keep the current success and error handling; show "The Idea Is Born" only after a confirmed `status: "success"` response. |
| Compatibility today | The server destructures only the four existing fields and Mongoose's strict mode drops unknown fields, so sending the new fields now would not break the API; they would simply be ignored. |

Owner input needed: the budget ranges and the service identifiers.

## 5. Deployment and infrastructure

| Item | Finding | Label |
|---|---|---|
| Frontend Vercel config | No `client/vercel.json`; defaults only | VERIFIED |
| Backend Vercel config | `Server/vercel.json`: legacy `builds` + catch-all `routes` to `api/index.js` | VERIFIED |
| API base URL | Hard-coded `https://zero-to.vercel.app/Api/v1/sendMessage` (HEAD); env override in the redesign | VERIFIED |
| SPA fallback | None. Deep links 404 on both frontends. | MEASURED NOW |
| Asset caching | Hashed bundles served `Cache-Control: public, max-age=0, must-revalidate` (no immutable caching) | MEASURED NOW |
| Redirect rules | None in the repository | VERIFIED |
| Production / preview mapping | Production `zero-to` and `zero-too` at `518bc68`; previews created for every pushed branch commit | VERIFIED (GitHub API) |
| Environment variables on Vercel | Not inspectable | NOT VERIFIED |
| Public domains | `zero-too.vercel.app`, `zero-to.vercel.app`, `zeroto-eg.vercel.app`; `zero-to.netlify.app` appears in the CORS allowlist (not inspected) | PARTIALLY VERIFIED |

Required for an isolated V3 staging environment (future phase):

1. A new Vercel project for V3, in a team the owner controls, deploying only the V3 branch.
2. A decision on Git deploys in the inaccessible `zero-to` and `zero-too` projects for the V3 branch (owner access, an ignored build step, or not pushing until resolved).
3. A SPA rewrite to `index.html` for all non-asset routes, which enables independently shareable project URLs.
4. Long-lived immutable cache headers for hashed assets.
5. A staging contact backend: separate database, sandboxed email transport, and a CORS allowlist for the staging origin only. The current backend cannot safely serve a staging frontend.

## 6. Performance baseline and risks

| Item | Finding | Label |
|---|---|---|
| Live JS bundle (`zero-too`) | 772,240 bytes raw; 248,552 bytes gzip | MEASURED NOW |
| Live CSS (`zero-too`) | 43,451 bytes raw; 9,326 bytes gzip | MEASURED NOW |
| Live JS bundle (`zeroto-eg`) | 770,421 bytes raw; 248,030 bytes gzip | MEASURED NOW |
| External fonts | Five Google Font families on both live sites | MEASURED NOW |
| Code splitting | None (no dynamic imports, no lazy routes) | STATIC CODE FINDING |
| Eager media at HEAD | Autoplay 6.16 MB video; full-resolution section backgrounds | STATIC CODE FINDING |
| Animation loops at HEAD | `setInterval` every 16 ms for 70 bubbles; infinite intro ring animation | STATIC CODE FINDING |
| Fixed intro delay at HEAD | 8.3 s | STATIC CODE FINDING |
| Redesign scroll handling | Listeners attached only while in view, rAF-throttled, cleaned up on unmount | STATIC CODE FINDING |
| Redesign measurements (LCP 3.54 s → 1.83 s; JS 247.72 KB → 50.91 KB gzip) | Local, throttled, earlier | HISTORICAL |
| Legacy measurements (load 0.93 s desktop / 1.17 s mobile; 1.5 MB after 8 s) | Previous session | HISTORICAL |
| LCP, INP, CLS, FPS today | Not measured | NOT VERIFIED |

Risks against the proposed V3 budgets:

- The current initial JS already equals the proposed 250 KB compressed budget for JS and CSS. ESTIMATED RISK: high unless MUI, Emotion, Swiper and framer-motion are removed from the V3 shell and the 3D engine is loaded on demand.
- Hero engine and assets (1.5–3 MB) on mobile networks: ESTIMATED RISK high; needs posters first, progressive loading and quality tiers.
- 60 FPS on desktop and 30–60 FPS adaptive on mobile: feasible only with measured quality scaling (ESTIMATED).

## 7. Mobile, accessibility and SEO

| Area | Committed `main` | Redesign | Gap against V3 |
|---|---|---|---|
| Responsive layout | Swiper slides; some sizes hide service text (HISTORICAL) | Breakpoints and short-screen still mode | Native mobile art direction needed |
| Touch | Swiper swipe | Native scroll; `<details>` | Thumb-friendly hold controls missing |
| Keyboard | Limited; slide-based | Skip link, focusable disclosures, Escape closes menu | Hold interactions need keyboard equivalents |
| Focus visibility | Not defined | `:focus-visible` outline (`index.css:35`) | Extend to all controls |
| Reduced motion | **No rules** (0 occurrences) | `prefers-reduced-motion` block and still mode | Per-scene alternatives needed |
| Alternative text | Some `<img>` elements without `alt` at HEAD | Decorative images `alt=""`, campaign images described | Maintain |
| Form accessibility | Formik errors | Labelled inputs, `role="status"` | Extend to the new fields |
| Browser history / direct navigation | None; deep links 404 | Hash anchors only | Routes, history and scroll restoration needed |
| SEO metadata | Title "Zero-To" only | Title + meta description + theme colour | Open Graph, canonical, structured data missing |
| Robots / sitemap | None | None | Missing |
| Semantic HTML | MUI `Box` divs | `header`, `main`, `section`, `footer`, headings | Maintain while adding Canvas |
| Search-engine access | Content rendered client-side inside slides | Content rendered client-side | Essential text must remain in the DOM outside the Canvas |

No WCAG compliance is claimed from source inspection.

## 8. Technical architecture gap analysis

| Subsystem | Current implementation | Gap | Reuse potential | Recommended future action |
|---|---|---|---|---|
| Application Shell | Swiper shell (HEAD); semantic shell (redesign) | No layered shell for DOM + Canvas | Medium (redesign semantics) | Phase 02: shell with DOM content layer and a Canvas layer |
| Design System | None (mixed CSS) | Tokens for the approved colours and fonts | Low | Phase 02: CSS custom-property tokens |
| Experience Orchestrator | None | Coordinates intro, scenes, audio, quality | None | Phase 04, kept small, grown from the vertical slice |
| Scene Director | None | Scene activation and lifecycle | None | Phase 02: minimal scene registry |
| Camera Engine | None | Cinematic camera paths | None | Phase 04 |
| Motion Engine | framer-motion | GSAP-based | Low | Phase 02: thin GSAP wrapper |
| Scroll Engine | Swiper / rAF variable | ScrollTrigger, pinned sequences | Pattern from redesign | Phase 05 |
| Interaction Engine | None | Hold primitive with persistent and temporary modes | None | Phase 02: `useHold` primitive with tests |
| Transition Engine | None | Eight transitions | None | Phase 05 |
| Audio Engine | None | Web Audio, off by default | None | Phase 11 |
| Quality Engine | Redesign device and motion gating | Ultra / High / Balanced / Lite tiers with frame-time measurement | Medium | Phase 02: tier store seeded by the redesign's checks |
| Asset Manager | None | Real loading progress, on-demand worlds | None | Phase 02: minimal loader reporting progress |
| Navigation Engine | Anchors / Swiper | Routed project URLs, history, scroll restoration | Router installed | Phase 02: React Router routes + SPA rewrite |
| Shared Canvas | None | Persistent R3F Canvas | None | Phase 02: one Canvas host |
| Scene lifecycle contracts | None | load, enter, exit, dispose | None | Phase 02: interface definition |
| Content manifests | Hard-coded arrays | Verified content in data files | Medium (`projects.js` shape) | Phase 02: manifests with original text only |
| Fallback architecture | None | WebGL failure, reduced motion, posters | Low | Phase 02: WebGL-failure fallback; posters later |
| Accessibility utilities | Redesign focus, skip link, reduced motion | Hold alternatives, announcements | Medium | Phase 02 onward |
| Testing infrastructure | None | Unit, end-to-end, visual, performance | None | Phase 02: Vitest, Playwright, bundle-size check |

**Smallest useful Phase 02 foundation for the first vertical slice:** application shell (DOM + Canvas layers), design tokens, React Router with SPA rewrite, a Zustand store for quality tier, motion preference and audio state (off by default), one persistent Canvas host with a scene registration contract and a WebGL-failure fallback, a thin GSAP + ScrollTrigger wrapper, a minimal asset loader that reports real progress, a verified-content manifest, a tested `useHold` primitive, and test plus bundle-size tooling. The Camera, Transition, Audio and full Orchestrator engines should grow out of the Phase 04 vertical slice, not be built in advance.

## 9. Roadmap dependencies

No phase is reordered, removed, combined or expanded. Dependencies and blockers:

| Phase | Depends on | Blocker found |
|---|---|---|
| 02 Foundation | Base SHA approval; preview-deployment decision | R01 (previews in inaccessible team) |
| 03 Signature assets | Confirmed vector logo master; 3D production capability | Logo master unconfirmed; no 3D pipeline evidence |
| 04 Intro and Hero | Phase 03 Living Zero | — |
| 06 Projects | Campaign sources, canonical names, proof for claims | Owner material missing |
| 07 Services | Corrected service definitions | Creative and Media definitions inconsistent |
| 08 About | Authentic team or studio imagery | None exists |
| 09 Contact | Working, isolated backend | Production API 500; no staging backend |
| 11 Sound | Original or licensed audio | None exists |
| 15 Release | Access to production Vercel projects | Team inaccessible |

Proposed change request (requires owner approval, not applied): request owner assets (campaign sources, logo master, team photos, contact details) at the start of Phase 02 so that Phases 03, 06 and 08 are not blocked later. This changes timing of a request only, not the phase order.

## 10. Risk register

### Actual findings

| Risk ID | Description | Evidence | Severity | Likelihood | Impact | Proposed mitigation | Required phase |
|---|---|---|---|---|---|---|---|
| R01 | Pushing any branch creates Preview deployments in the inaccessible `zero-tos-projects` team, including a backend preview | 8 previews from `old-zeroto` (GitHub deployments API) | HIGH | Certain | Uncontrolled V3 previews; possible backend builds from V3 code | Owner obtains access or disables Git deploys for the V3 branch; V3 uses its own project | 02 |
| R02 | Production contact API returns 500 | MEASURED NOW; `Server/api/index.js:20-22` | CRITICAL (business) | Confirmed | Leads from the live site are lost | Separately authorized investigation of logs and database settings; outside V3 scope | Owner / 09 |
| R03 | A staging frontend would write to the production database and email the real inbox | `api/index.js:9-13`, `utils/email.js` | HIGH | High | Data contamination, false leads | Separate staging API, database and sandboxed email | 02 / 09 |
| R04 | The working tree is the only copy of the previous redesign | `git status` | HIGH | Medium | Permanent loss through an accidental reset, clean or checkout | Preservation procedure in [V3-STARTING-STRATEGY.md](V3-STARTING-STRATEGY.md) before Phase 02 | Before 02 |
| R05 | Redesign copy conflicts with locked decisions (headline, philosophy wording) | WT `Home.jsx:95`, `OurPhilosophy.jsx:5` | MEDIUM | Certain if reused | Violates approved decisions | Use original wording and the approved headline | 02 / 04 / 08 |
| R06 | AI-generated sculpture mistaken for a brand asset | `client/README.md` provenance section | MEDIUM | Medium | Violates 00.6 (Living Zero from brand geometry) | Use only the vector logo as the geometry source | 03 |
| R07 | Unverified outcome claims in original campaign descriptions | HEAD `LatestProjects.jsx:23,29,41` | HIGH | High if copied | Untruthful content; health-adjacent claim for Monstel | Do not use without owner proof | 06 |
| R08 | Email validation rejects valid addresses; email sent before save | `Server/app.js`, `mesagesModel.js:14` | MEDIUM | Confirmed (static) | Lost leads; duplicates | Fix in Phase 09 under authorization | 09 |
| R09 | No SPA fallback | Deep link 404 (MEASURED NOW) | HIGH | Certain | Breaks shareable project URLs | SPA rewrite in the V3 project | 02 |
| R10 | Hashed assets not cached long-term | `max-age=0` (MEASURED NOW) | LOW | Certain | Repeat-visit cost | Immutable cache headers | 13 |
| R11 | Two lockfiles | `package-lock.json`, `yarn.lock` | LOW | Medium | Dependency drift | Keep one in V3 | 02 |

### Potential future risks

| Risk ID | Description | Evidence | Severity | Likelihood | Impact | Proposed mitigation | Required phase |
|---|---|---|---|---|---|---|---|
| R12 | Initial JS budget already used | 248,552 B gzip (MEASURED NOW) | HIGH | High | LCP and shell targets missed | Remove legacy UI libraries; code-split 3D | 02 / 13 |
| R13 | R3F 9 / React 19 installed by accident | Peer ranges (INFERRED) | MEDIUM | Medium | Install conflicts or forced React upgrade | Pin R3F 8, Drei 9 | 02 |
| R14 | Missing campaign source material | Inventory | HIGH | High | Decode limited to final artwork | Request owner material now | 06 |
| R15 | No authentic team imagery | Inventory | HIGH | Certain | Human Story not possible authentically | Owner photos or a people-free approach | 08 |
| R16 | Asset licences undocumented | No records | MEDIUM | High | Legal exposure | Verify or replace each asset | 03 |
| R17 | 3D production capability unproven | No 3D assets or pipeline | HIGH | Medium | Phase 03–04 delays; fidelity shortfall | Art direction lab; decide in-house vs outsourced | 03 |
| R18 | Visual fidelity vs performance | Approved balance (00.17) | HIGH | Medium | Either quality or frame rate suffers | Quality tiers, measured budgets | 03–13 |
| R19 | Animation and transition complexity | Eight transitions, three hold modes | HIGH | Medium | Schedule overrun, bugs | Build from one vertical slice; shared primitives | 04–07 |
| R20 | Shader compatibility (mobile GPUs, Safari) | Platform risk | MEDIUM | Medium | Rendering errors | Fallback materials, device testing | 03–12 |
| R21 | GPU memory pressure on mobile | Platform risk | HIGH | Medium | Crashes, reloads | Texture budgets, disposal contracts, Lite tier | 12 |
| R22 | Safari WebGL and audio behaviour | Platform risk | MEDIUM | Medium | Feature gaps | Safari test matrix | 12 / 14 |
| R23 | Browser audio autoplay restrictions | Platform policy | LOW | Certain | Sound blocked | Already mitigated: sound off by default, explicit activation | 11 |
| R24 | Hold interactions implemented identically by mistake | `AGENTS.md:17-19` | HIGH | Medium | Violates locked decisions | One primitive with explicit modes and tests per mode | 02 |
| R25 | Essential content hidden behind Canvas or holds | V3 requirement | HIGH | Medium | Accessibility and SEO failure | DOM content layer; non-hold access to project details | 02 onward |
| R26 | SEO weakness of a client-rendered single page | No meta, OG, sitemap | MEDIUM | High | Poor discoverability | Metadata per route, sitemap, prerendering decision | 13 |
| R27 | No testing infrastructure | None present | MEDIUM | Certain | Regressions undetected | Vitest, Playwright, visual and performance checks | 02 |
| R28 | Contact API reliability after V3 launch | R02, R08 | HIGH | High | Success animation shown without real delivery if mishandled | Show success only after a confirmed server response; monitor | 09 |
| R29 | Release blocked by lack of access to production projects | Team inaccessible | HIGH | Medium | Phase 15 cannot proceed | Resolve access early | 15 |

## 11. Testing limitations

- No automated tests exist in the repository (frontend or backend).
- Phase 01 ran no builds, tests, Lighthouse, FPS or Core Web Vitals measurements.
- The contact flow was not exercised; no POST was sent.
- Live checks were limited to passive GET requests and bundle size measurement.
- Vercel runtime logs and environment variables for the production projects are inaccessible.
- External package compatibility and licences were not re-verified online.
- Images were not visually reviewed one by one.

## 12. Recommendations for Phase 02

1. Approve the base `main` at `518bc6898e04b1297e01b6b9b53155fce294c52f` and strategy Option C.
2. Run the preservation procedure for the uncommitted redesign before creating anything.
3. Decide how previews in `zero-tos-projects` are handled (R01) before the first push.
4. Build the minimal foundation listed in section 8, including the `useHold` primitive with explicit persistent (Create) and temporary (Decode, Transform) modes and tests for each.
5. Create a separate V3 Vercel project with a SPA rewrite and immutable asset caching.
6. Do not connect the V3 staging frontend to the production contact API; use a stub or an isolated staging backend.
7. Pin React 18, R3F 8 and Drei 9 after re-verifying peer ranges and the GSAP licence.
8. Remove MUI, Emotion, Swiper, framer-motion, Formik, Yup and axios from the V3 tree; reuse the installed React Router.
9. Restore the original philosophy wording and use the approved Hero headline.
10. Send the owner a single request for the missing material listed in [CONTENT-INVENTORY.md](CONTENT-INVENTORY.md) section 5.

Acceptance gates for Phase 02: preservation archive verified by hash; base SHA re-checked with `git ls-remote`; clean build; passing tests for all three hold behaviours; initial bundle within budget; isolated staging URL with deep links working; no change to `main`, `old-zeroto` or existing deployments.
