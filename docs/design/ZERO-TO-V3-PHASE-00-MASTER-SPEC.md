# ZERO-TO V3 — Phase 00 Master Specification & Implementation Roadmap

**Project:** The Creative Dimension  
**Repository:** `noorhesham9/zero-to` — https://github.com/noorhesham9/zero-to  
**Status:** Phase 00 CLOSED / 17 of 17 creative and architecture decisions approved; Master Implementation Plan approved.  
**Current authorized next step:** Phase 01 — Repository & Asset Audit, strictly read-only.  
**V3 implementation:** Not started. This document is a design and engineering contract, not an implementation report.  
**Document version:** 1.0 — 2026-12-11

## 0. Instructions to every coding agent

Read this entire document before planning or changing anything. Treat it as the persistent source of truth for ZERO-TO V3, alongside the owner's latest explicit instructions and the current phase-specific prompt. The phase prompt grants scope; this specification does NOT grant authorization to execute all phases. If there is a conflict or an approved decision appears infeasible, report it and request a change decision rather than silently redesigning the experience.

- Phase 00 is locked. Preserve all approved creative, interaction, mobile, sound, technical and deployment decisions.
- Execute only the explicitly authorized phase. Stop after its report and wait for acceptance. No automatic progression, merge or production release.
- Currently Phase 01 is read-only: no repository writes (including reports), dependency installation, generated build/cache files, branch/worktree creation or switching, commits, pushes, migrations, test submissions, emails, deployment changes or implementation. Return findings as Markdown in the response. Read-only remote verification is allowed without changing local refs. Preserve existing uncommitted changes. Record initial/final state.
- Never modify `main`, `old-zeroto`, existing production deployments or legacy assets as part of V3. Do not create the proposed V3 branch until Phase 02 is authorized and the exact base SHA is approved.
- Inspect actual source, assets and package versions before editing. The historical information below is not proof of current repository state.
- Visual ambition is a requirement, not decoration. Generic agency templates, basic fades/scales in place of complex transitions, primitive placeholder shapes sold as final assets, and fabricated business functionality are unacceptable.
- Build a real, original creative experience. KPR is an artistic quality reference, not a template to copy. Do not reuse its illustrations, logos, code, audio, proprietary patterns or models.
- Keep all business information truthful. Do not invent client deliverables, metrics, strategy, testimonials, team members, services or contact details.
- Report failures, untested cases, missing assets and limitations honestly. A passing build is not visual acceptance.
- Each phase must provide evidence and protect previously accepted work. Never silently reduce the design to save time or compute. Use an approved alternative or raise a change request.

### Status terminology

**LOCKED** = owner-approved requirement. **TARGET** = proposed engineering/visual target inside the approved plan, subject to actual measurement and documented approval of exceptions. **CANDIDATE** = implementation option to verify during the appropriate phase. **HISTORICAL** = earlier report, not newly verified. **OWNER INPUT** = content/assets/choice still needed. Mockups and interactive labs shown during Phase 00 were conceptual demonstrations only, not production-ready assets or code. This document preserves their intended behavior and composition, not their prototype implementation.

## 1. Product mission and baseline

ZERO-TO is an English-language creative/marketing agency portfolio. The site must communicate its real work, services, personality and philosophy, and convert interest into genuine contact inquiries. Its ambition is an immersive cinematic website, not a conventional brochure or an interactive game that hides business information.

Narrative: **From Zero. To Everything. Back to Zero.** A single point of energy becomes an entire creative dimension, transforms into real agency work, reveals what is behind the ideas, demonstrates creative capabilities, reveals the human mind behind creation, and returns to a new point of origin: the visitor's idea.

### Historical baseline (verify in Phase 01)

Earlier project report, dated 2026-12-11, compared the original code at `518bc68` (full known legacy base `518bc6898e04b1297e01b6b9b53155fce294c52f`) against a previous improved version. Historical URLs: https://zero-too.vercel.app/ (existing site), https://zeroto-eg.vercel.app/ (separate legacy delivery reference), https://zero-to.vercel.app/Api/v1 (backend reference). Do not infer their current deployment or branch mappings. The `old-zeroto` branch was created from the historical base and later received separate legacy changes; that delivery is frozen and out of V3 scope.

Original site: React 18 / Vite, single-page full-screen Swiper sections Home, About Us, Philosophy, Latest Projects, Services, Contact. Historic styling used space imagery and gold `#998055`, fixed navigation/footer, 1.1-second slide transitions, autoplay projects and a 6,156,423-byte `home_video.mp4` hero. The original loading sequence could run 8.3 seconds after starting. The previous improved version used native scrolling, a 2D pre-rendered cobalt double-zero sculpture, scroll-driven transform to Royal Tower artwork, editorial project cards, service accordion, local fonts, responsive images, lazy media and contact error retention. It was not real-time 3D. Preserve good performance and functional patterns where relevant; do not confuse previous redesign with V3.

Historical measurements (median of three local production cold visits; Chrome 390×844, DPR 2, 1.6 Mbps down / 750 kbps up, 150 ms latency, 4× CPU throttle):

| Metric | Original | Previous improved |
|---|---:|---:|
| LCP | 3.54 s | 1.83 s |
| Report-defined hero readiness | 11.75 s | 1.89 s |
| Transfer through readiness + 600 ms | 2.11 MB | 137 KB |
| Requests in measurement window | 26 | 8 |
| Main JS gzip | 247.72 KB | 50.91 KB |
| Main CSS gzip | 9.25 KB | 4.34 KB |

Readiness definitions differed with the old intro versus new hero; not directly equivalent to a standard web vital. These numbers are historical, not V3 targets or fresh measurements. The report mentions disabled pricing slides and `Zero-To Plans.pdf`; pricing is not in approved V3 scope. Do not revive offers or nonworking social links without verified content and approval.

## 2. Approved decision register (17/17)

| ID | Area | Final decision |
|---|---|---|
| 00.1 | Creative direction | E — Hybrid Experience |
| 00.2 | Signature interaction | Press & Hold to Decode; shared interaction language |
| 00.3 | Personality | D — Cinematic Experimental Identity |
| 00.4 | Color | D — Chromatic Multiverse |
| 00.5 | Typography | D — Multi-Layer Cinematic + Kinetic Typography |
| 00.6 | World | E — The Creative Dimension; Living Zero D; hybrid world architecture |
| 00.7 | Intro | D — The Birth of ZERO; transition D; 3.5 s; once/session; skip; adaptive loading |
| 00.8 | Hero | D — The Creative Dimension; hybrid mouse D; Hold to Create; headline A; cinematic scroll exit |
| 00.9 | Scroll | C — Hybrid Cinematic Scroll; all eight transitions; dynamic intensity; adaptive HUD |
| 00.10 | Projects | D — The Campaign Universe; opening C — Seamless Routed Experience; **Decode A — Temporary Reveal**; 1.6 s; individual campaign worlds |
| 00.11 | Services | D — The Creative Engine; layout C — Cinematic Adaptive; temporary Transform; hybrid navigation |
| 00.12 | About | D — The Minds Behind Creation; layout C — Cinematic Editorial; cinematic manifesto; combined interaction; partnership enabled |
| 00.13 | Contact | Ending D — The Beginning of Everything; layout D — Cinematic Gateway + Intelligent Contact; headline A — WHAT'S YOUR ZERO?; extended optional fields; footer C; success animation enabled |
| 00.14 | Navigation | D — Navigation Dimension; HUD C; cursor C; buttons D; fullscreen mobile menu; all micro-interactions |
| 00.15 | Sound | D — Adaptive Cinematic Soundscape; UI C selective; control C; optional invitation; brand signature and adaptive sync enabled |
| 00.16 | Mobile | D — Adaptive Native; scroll C; touch C; adaptive graphics; settings and thumb-friendly hold enabled |
| 00.17 | Architecture | C — Hybrid Cinematic Experience Engine; rendering C shared canvas + modules; preserve React/Vite; hybrid assets; balanced performance; isolated deployment; full testing and execution rules |

**Critical precedence:** The owner changed Projects Decode from the initially recommended hybrid/persistent reveal to Option A. Completed Decode must disappear when pressure is released. Services Transform follows the same temporary behavior. Hero Create remains the distinct persistent completed transformation. Never normalize all three interactions to the same behavior.

## 3. Creative and visual system (00.1–00.6)

### 00.1 Hybrid experience

Combine four creative directions, not four disconnected websites:
- Birth of Creation: dark origin, particles, energy, logo and creation from zero; intro and ending.
- Creative Multiverse: interconnected environments, camera motion, portals, distinct worlds; hero and services.
- Creative Machine: creative process, exploded layers, visual analysis and transformation; Decode and services.
- Beyond Imagination: surreal geometry, impossible perspectives, kinetic type, unexpected transitions; projects and ending.

### 00.2 Press & Hold design language

The interaction should feel like activating a power inside the scene: charging energy, breaking the current visual reality apart and revealing hidden elements. A visible circular target, progress ring, immediate response, scan lines, energy wave, thin technical HUD panels and optional synced sound form a recognizable language. It is never a mandatory gate to content. Detailed states are in section 6.

### 00.3 Cinematic Experimental Identity

Dark futuristic scenes + bold experimental art direction + premium minimalism. Alternate immersive scenes with spacious editorial sections; use asymmetric composition, thin grids, custom borders, clipped images, layers, oversized typography and distinctive camera moves. Keep a persistent minimal navigation language across radically different scenes. Use calm moments to make high-energy moments meaningful. Avoid repeated identical cards, random gradients, heavy autoplay as a shortcut or constant decorative movement.

### 00.4 Color system — Chromatic Multiverse

| Token | Hex | Purpose |
|---|---|---|
| Origin Black | `#08090D` | Void, intro, ending, dark stage |
| Editorial White | `#F5F4F0` | Work gallery, human/editorial content, form |
| Signature Cobalt | `#3155FF` | Signature sculpture, accents, energy |
| Dimension Violet | `#A89AF5` | Creative worlds and decode language |
| Creative Orange | `#FF7548` | Energy and selected world accents |
| Energy Lime | `#C9FF38` | Selective contrasting accent |

Preserve original logo (not a rebrand). Use scene-level tokens and contrast-aware HUD, cursor and text. Client campaign colors take precedence inside their own worlds. Palette suggestions for specific projects are concepts, not claims about the real client identity. Geometry of the brand pattern must derive from actual logo assets, not KPR's pattern. Use restrained borders, adaptive frame and recognizable progress/hold indicators as a unifying identity.

### 00.5 Typography

Candidate families: Space Grotesk / Archivo Black (display); Manrope / Inter (body); IBM Plex Mono (technical); Bodoni Moda (occasional artistic italic). Final families, weights, character coverage and commercial license must be verified and approved visually. Avoid loading every candidate.

Desktop scale targets: cinematic display 120–240 px; hero 96–180 px; section 64–120 px; project 48–96 px; body 16–20 px; technical label 11–13 px. Use fluid responsive sizes and readable wrapping, not fixed sizes on small screens. Layer typography in front of and behind objects; mask and stagger reveals, perspective, morphing, vertical words and letter-based scene transitions. Text must remain readable and semantically present after motion. Do not make primary copy canvas-only.

### 00.6 The Creative Dimension and The Living Zero

World concept E: combine an abstract universe, optional creative-city architecture, impossible art gallery and creative laboratory. Do not force a literal city into every scene. Scene roles: Origin = void; Hero = abstract cinematic architecture; Work = creative gallery; Decode = technical lab; Services = interconnected worlds; About = human/editorial art; Contact = return to origin.

Signature object option D: **The Living Zero**, an original sculptural extension of the real logo. It can become a core, interlocking structure, portal, fragments, particles and reconstructed forms. Materials: polished chrome/cobalt metal, refractive glass, liquid metal, wireframe and matte; use physically convincing reflections, controlled lighting and high-quality geometry. Camera: dolly, orbit, fly-through, parallax and selected impossible perspectives. Use actual 3D where transformation or perspective requires it; use 2.5D, image planes, pre-rendered complex static artwork, SVG/CSS and shaders where more efficient. No primitive torus pair as final delivery. Produce source models and optimized variants.

## 4. Full journey and scene direction (00.7–00.9)

The main sequence is Intro → Hero → Royal Tower featured campaign → Creative Archive → optional project exploration/Decode → Services → About & Philosophy → Partnership → Contact cinematic gateway → usable form → Infinite Loop Footer. Direct navigation may bypass any cinematic sequence. Decode is optional inside project experiences, never a mandatory separate homepage section.

### 00.7 Intro — The Birth of ZERO

LOCKED: full cinematic animation target 3.5 seconds after critical readiness; once per browser session including refresh, skip from the beginning, actual asset progress, adaptive loading. Do not force the user to wait for all assets and then replay 3.5 seconds if unnecessary. Provide a safe escape and fail-open fallback.

| Time (concept target) | Direction |
|---|---|
| 0–0.45 s | A single point appears in the void |
| 0.45–1.10 s | Particle energy gathers |
| 1.10–1.85 s | FROM ZERO. kinetic type emerges |
| 1.85–2.60 s | Original logo forms and hands off to Living Zero |
| 2.60–3.50 s | Portal/camera enters hero, maintaining visual continuity |

Transition D combines logo materialization, energy wave and portal fly-through. No blank flash, duplicate logo ghost, fake progress or unnecessary full-screen blockage. Provide optional sound invitation without gating; default muted. Mobile full/2.5D, low-bandwidth fallback, reduced-motion direct/simple entrance. Optional replay in navigation is a candidate, not required by default; Return to Origin must not replay loading.

### 00.8 Hero — The Creative Dimension

Headline **FROM ZERO. TO EVERYTHING.** Primary composition: Living Zero monument inside a surreal cinematic environment, oversized layered type, authentic campaign glimpses, adaptive logo/menu top corners, Independent Creative Agency label, Explore Work CTA and context-aware scene/scroll/sound indicators. Use original assets rather than speculative client artwork.

Ambient motion: calm camera drift, particles, reflections and lighting. Mouse option D combines object tracking, environmental parallax and interactive energy field, without moving essential controls out of reach. Mobile uses vertical composition, touch/ambient response and optional device motion rather than a smaller desktop scene.

Hold to Create: 1.6-second target; immediate contact response, around 0.4 s charging, 0.8 s transformation, 1.2 s activation, 1.6 s creation wave. Reveal a new composition of actual agency work. Early release reverses; completed transformation persists. It is optional, never blocks Explore Work or scrolling. Provide keyboard/touch and direct alternative.

Hero exit scroll storyboard (normalized progress, not fixed scroll distance):
- 0–20%: world awakens.
- 20–45%: camera approaches Living Zero.
- 45–70%: portal transforms toward first project.
- 70–100%: emerge in Royal Tower cinematic campaign.
- Reverse scroll restores the previous composition coherently.

### 00.9 Hybrid Cinematic Scroll and transition library

Native vertical scroll for ordinary content; selective pinned/scrubbed sections for key transformations. No scroll hijack, forced slide-by-slide navigation, excessive pin distance or mandatory animation sequence. Support fast scroll, reverse progress, resize, direct nav, browser history, touch and reduced motion. A central progress controller coordinates camera, model, type, layers, lighting and effects.

| ID | Transition | Visual intent / primary use |
|---|---|---|
| T01 | Shared Element Transformation | Full-screen Royal Tower image becomes a rotated/clipped element in asymmetric off-white archive; no duplicate ghost |
| T02 | Geometric Mask Reveal | Original logo-derived pattern fills then reveals a world |
| T03 | Portal Fly Through | Camera travels through Living Zero or dimensional gateway |
| T04 | Liquid Distortion | Organic morph or visual material distortion |
| T05 | Exploded View | Separate/recombine geometry, images and campaign layers |
| T06 | Infinite Zoom | Detail/letter becomes the next world |
| T07 | Typography Takeover | Oversized moving text masks or transforms the scene |
| T08 | Energy Wave | Activation pulse travels through the scene |

Suggested scene mappings: Intro→Hero particle/portal; Hero→Royal Tower portal/liquid; featured campaign→archive shared element; Royal Tower→Aghnam mask; Aghnam→Efreshha exploded layers; Efreshha→Monstel liquid; project→Decode energy/explosion; Decode→project reverse reconstruction; archive→services type takeover; services→About deconstruction; About→philosophy type; partnership→Contact convergence/portal. Mappings are design direction; precise paths and timing refined in phase-specific visual QA. Dynamic motion: calm ambient, cinematic camera, high-energy transformation, then rest. Reduced motion must offer direct navigation and stable content rather than forcing a full animated journey.

## 5. Work, services and human storytelling (00.10–00.12)

### 00.10 Projects — The Campaign Universe

Approved presentation D combines a featured cinematic campaign, a three-dimensional gallery, asymmetric editorial archive and optional behind-the-idea exploration. Begin with Royal Tower in a full-screen composition, then transform that same artwork into a gallery element on off-white. Gallery: variable image sizes and angles, clipped forms, foreground/background separation, asymmetric placement, perspective, subtle hover tilt, drag, mobile swipe, click-to-open, a direct all-project list and return to the same position. Do not build four identical cards or hide work behind mandatory gestures.

| Actual historical project | Proposed cinematic direction | Visual language (not verified client identity) |
|---|---|---|
| Royal Tower — Idea Estate | Architectural world, scale, camera approaching or flying through architectural detail | Premium dark/gold reference; preserve actual campaign artwork |
| Aghnam Aldera | Bold food campaign, energetic composition and rhythmic cuts | Red/bold reference only |
| Efreshha w Farfeshha | Playful online shopping world, floating collage and exploded content | Purple/playful reference only |
| Monstel | Organic hair-care world, liquid transitions and product-focused composition | Neutral green/premium reference only |

Project opening option C: seamless routed experience, visually like an uninterrupted shared-element transition, technically shareable URLs with independent titles, metadata, history, back/forward support and deep links. Proposed routes `/work`, `/work/royal-tower`, `/work/aghnam-aldera`, `/work/efreshha-w-farfeshha`, `/work/monstel`. Validate actual slugs; on direct load, render a coherent page without requiring previous scenes or intro. Back returns to prior gallery scroll/selection. Next project offers direct navigation plus cinematic transition. Case studies remain readable independently of the interaction.

**Inside the Idea — Hold to Decode: Option A, TEMPORARY REVEAL, 1.6 s.** Full visual transformation: energy field, shader distortion, camera move, separation of project elements, thin connecting lines, floating technical HUD panels, vertical typography, scan, completed energy pulse, sustained subtle activity while held. HUD layers may contain real strategy, concept, identity, creative process, before/after, artwork detail or results only if supported by original source materials. If only finished artwork exists, reveal actual visual components/available imagery, not invented process or results. Use an ordinary details button/route to let users read comfortably, including users who cannot hold. Interaction release is NOT navigation out of the project; restore the original scene. Mobile places the control low enough to avoid covering the revealed content.

Decode storyboard: 0% intact campaign; 25% charging/ripple; 50% deconstruction and depth; 75% panels/lines/camera change; 100% complete wave and stable animated decoded scene; release initiates visible reverse reconstruction immediately. Do not implement as a static overlay that just fades in. Do not latch after full progress. Project-specific compositions must be approved with actual assets.

### 00.11 Services — The Creative Engine

Approved D combines orbit/portals/oversized manifesto type within one transforming shared visual engine; approved layout C shows the active service as a full cinematic scene with compact fixed direct-selection controls; detailed reading may use split layout. Services are distinct visual states of a shared engine, not six simultaneously loaded worlds or six compulsory long pinned screens. Navigation hybrid: scroll + click + swipe; direct service list always accessible. Selection changes visual composition, materials, lighting, typography and geometry. Service descriptions must be available without hold. Use actual company service copy after audit: historical Creative description discussed e-commerce and Media discussed mobile applications, so do not silently rewrite these as verified business facts.

| Service | Suggested scene palette | Raw state → transformed state | Primary motion |
|---|---|---|---|
| Web Development | Dark cobalt `#101B46` | Wireframes → assembled digital interface | Wireframe Assembly |
| Branding | Editorial off-white | Geometry → visual identity system (illustrative or verified brand materials) | Geometry Morphing |
| Social Media | Energy lime | Single idea → connected content network | Exploding Content Layers |
| Creative | Dimension violet | Simple object → surreal artistic composition | Liquid Morph |
| Media | Charcoal | Lens → cinematic frames/story | Lens Fly Through |
| Marketing | Creative orange | Idea → conceptual strategy/network | Network Expansion |

Hold to Transform is temporary: release restores raw state. Use visual transformation distinct from campaign Decode (creation/assembly rather than exposing campaign panels). Timing to be tuned and documented in Phase 07; 1.6 s shared-engine starting point is a candidate, not a separately approved service timing. Avoid fake service deliverables, analytics or guarantees. Connect services to verified relevant projects if relationships exist. CTA **LET'S CREATE SOMETHING.** opens Contact with interested service preselected, editable by visitor; no preselection otherwise. On mobile provide horizontal swipe within the service region plus direct list, and do not intercept vertical scrolling.

### 00.12 About & Philosophy — The Minds Behind Creation

Approved direction D; layout C — cinematic editorial experience combining Human Side, Creative Manifesto and Mind of ZERO. Change rhythm after technical worlds: human, warm, calmer About; more dynamic philosophy. Use authentic team/studio photos only if available; otherwise real agency creative materials and artistic compositions without fake staff imagery. Combine cinematic human collage, creative wall with real works/sketches and bold text. Interactive depth, magnetic ideas and connected dots are combined selectively; no fourth signature hold.

Storyboard (English wording below is proposed creative copy, not verified existing agency text):

1. THE QUESTION — WHAT MAKES US DIFFERENT? Services sculpture deconstructs and reveals the human side.
2. THE PEOPLE — HUMAN BY NATURE. CREATIVE BY CHOICE. Layered editorial collage, monochrome/real creative imagery, asymmetric layout; clear About copy.
3. THE PHILOSOPHY — cinematic kinetic manifesto; words enter between photographs and can become the next scene via letter/zoom transformation. Suggested sequence: WE DON'T JUST CREATE. WE QUESTION. / STRATEGY MEETS IMAGINATION. / BREAK THE ORDINARY. / NOT JUST CLIENTS. PARTNERS. / FROM ZERO. TO IMPACT. Preserve actual existing philosophy, vision and mission; validate new copy.
4. THE PARTNERSHIP — **Our Customers Are Our Partners.** Two distinct sculptures representing agency and client approach, interact and form a shared composition with coordinated geometry, materials, lighting and camera. Blue/orange concept contrast; living zero returns to the narrative. This is a symbolic visual, not an invented client claim.
5. THE NEXT IDEA — THE NEXT IDEA IS YOURS. Reconstruct into ending/Contact.

Motion emphasis concept (relative, not a benchmark): Hero ~90, Projects ~95, Services ~85, About ~45, Philosophy ~70, Contact opening ~85, Contact form ~10. Human scenes preserve natural reading and are not constant animated spectacle. Mobile uses vertically layered collage and readable manifesto.

## 6. Shared interaction contract (critical)

| State / event | Hero Create | Projects Decode | Services Transform |
|---|---|---|---|
| Idle | Original hero | Original campaign | Raw service world |
| Pointer/key down | Immediate response | Immediate response | Immediate response |
| Charge | ~1.6 s target | 1.6 s target | Tune during Phase 07 |
| Early release | Reverse from current progress | Reverse from current progress | Reverse from current progress |
| Completion | Creation wave, transformed state persists | Reveal + impact, remain revealed only while held | Transformed state only while held |
| Release after completion | Keep completed transformation | Restore immediately | Restore immediately |
| Re-press while restoring | Resume from current safe progress where applicable | Resume from current progress | Resume from current progress |
| Cancellation / leave / blur / navigation | Resolve to safe state, clear input ownership | Restore, no stuck reveal | Restore, no stuck reveal |

Implementation contract: normalized progress; state machine such as idle → charging → active/completed → restoring → idle; persistent Create uses a distinct completed state. Release restoration target ~400–650 ms, visually reconstructing layers, geometry, lighting, HUD and camera instead of hiding instantaneously. Handle pointer capture, pointerup, pointercancel, lostpointercapture, keyboard keyup, window blur, hidden tab, route changes, menu interruptions, rapid repeat, touch interruptions and unmount. No repeated completion sound or uncontrolled overlapping timelines. Hold button position stable during the interaction; prevent native selection/context menu only on the dedicated control. Never globally disable scrolling or browser gestures. Focusable controls with labels, visible progress/feedback and accessible alternative that exposes actual content without requiring continuous pressure. Keyboard Space/Enter where appropriate; ordinary accessible reading option independent of temporary visual mode. The user must always be able to leave or navigate.

## 7. Contact & ending (00.13)

Approved D The Beginning of Everything + D Cinematic Gateway & Intelligent Contact. Story: partnership sculpture separates → fragments converge → Origin Core (same visual motif as intro) → kinetic **WHAT'S YOUR ZERO?** → new portal for visitor's idea → readable contact form. CTA START SOMETHING and scroll/direct nav reach form without mandatory fourth hold. Use portal scaling, depth/camera and circular reveal to open a light editorial contact layout. The form itself is calm; stop distracting background motion during typing. Mobile single column, safe area, keyboard handling and normal scroll.

| Form field | Requirement |
|---|---|
| Full name | Required |
| Email | Required |
| Phone | Optional, preserve/verify existing Egyptian number validation |
| Interested services | Optional multi-select, six verified services plus Other if approved copy supports it; prefill from service CTA, removable |
| Project budget | Optional; proposed labels Small/Medium/Large/Let's discuss, final choices subject to agency and backend verification |
| Project description | Required |

Proposed copy: LET'S MAKE IT REAL. / GREAT IDEAS START AT ZERO. / START A CONVERSATION. These are design copy proposals, not verified company statements. Do not make the form a forced step-by-step questionnaire. Real loading/submission state with duplicate prevention, explicit validation, retain input on network/server error, retry without losing brief. Clear fields only on confirmed success as appropriate. Existing API backwards-compatible; verify actual storage and email contract, add optional fields safely. No invented success. After confirmed server success: The Idea Is Born — form elements converge into light, new energy core forms, energy wave, then clear **YOUR ZERO BEGINS.** and confirmation. Reduced-motion alternative must still communicate success. Error does not play success sequence. See backend section below.

Footer C — The Infinite Loop: dark minimal final composition featuring Living Zero/origin, **BACK TO ZERO.** and RETURN TO THE ORIGIN, with verified contact and social links, navigation and copyright. Return to hero via short coherent transition without replaying loader. Keep footer links accessible and real; do not publish placeholder links.

## 8. Navigation & micro-interactions (00.14)

### Navigation Dimension D and Adaptive HUD C

Fullscreen editorial menu combines clear large numbered links with cinematic scene preview on the other side, using original assets/scene compositions. Proposed labels HOME, WORK, SERVICES, ABOUT, CONTACT. Philosophy accessible via About/section link; no requirement for a separate top-level route. On hover/focus desktop preview changes, click selects destination; mobile uses direct tap, compact or lightweight preview, never a two-tap requirement. Logo/menu remain accessible across scenes. Menu transition concept: 0–150 ms menu morph to Close; 150–350 ms scene retreats; 350–550 ms brand pattern reveals; 550–750 ms kinetic links; 750–900 ms preview. Reverse closing; restore exact scroll/focus, support Escape, prevent background interaction while modal menu open, restore body scroll; direct nav cancels incompatible animations and jumps without playing intervening scenes. Native links/history and accessible modal semantics. Mobile top corners + fullscreen menu, no bottom nav.

HUD adapt to scene: full cinematic frame on hero; restrained corners on archive; expanded technical elements during Decode; service name/index on services; minimal editorial About; quiet Contact. Persistent logo/menu, optional sound control, scene/scroll progress and context-relevant hints. Keep contrast adaptive, safe areas and mobile clearances. No permanent busy crosshairs.

### Cursor C — Contextual Morphing

Default small indicator; contextual View, Drag, Hold/progress, Play and Link states; color/contrast follows background. Use on precise-pointer desktop only; retain native pointer where necessary, especially inputs/text selection; touch gets tap feedback rather than simulated cursor. Do not obscure content or rely on cursor label as sole action cue. Keyboard access and reduced-motion fallback.

### Buttons D and motion library

Primary filled pill with arrow; secondary outlined pill; editorial text link with animated underline/arrow; circular Hold control with progress ring and technical label. Combine magnetic attraction, liquid fill, kinetic text/icon for significant CTA, not every functional control at maximum intensity. Stable hit targets, keyboard focus and immediate press feedback. Additional approved interactions: image depth/tilt, animated links, localized energy pulse on selected actions, selective image scan/distortion, input focus feedback and living loading/audio/progress indicators. Touch equivalents without hover dependency. Avoid arbitrary looping UI.

Timing targets: click 80–150 ms; cursor morph 150–250 ms; button hover 250–400 ms; image tilt 350–600 ms; menu 750–900 ms; direct navigation 500–1000 ms; Decode 1600 ms; restoration 400–650 ms. These are starting ranges, not reason to delay response. Transitions interruptible/reversible where appropriate.

## 9. Sound design (00.15)

Approved D Adaptive Cinematic Soundscape: atmospheric + electronic + cinematic impact + interaction layers; one coherent sound identity, not unrelated tracks hard-cut at every section. The Sound of Zero signature has three phases: Origin (low pulse from silence), Creation (rising convergence), Impact (resolution/resonance). Variants for intro, hero, hold, ending and success. Produce original/licensed sounds; conceptual sound lab was not final production audio. No KPR audio reuse.

| Scene | Sound direction |
|---|---|
| Intro | Silence → particle energy → metallic formation → portal whoosh, only if enabled |
| Hero | Deep quiet ambient drone and subtle energy |
| Work | Campaign-sensitive restrained atmosphere, no invented brand soundtrack |
| Decode | Rising charge, scan, mechanical separation, completed bass impact, stable energy while held, reverse sweep on release |
| Services | Geometric/electronic shaping, distinct material cues |
| About/Philosophy | Warm, calmer tonal atmosphere and deliberate silence |
| Ending | Return to origin signature, convergence and silence |
| Form | Quiet or near-silent; success cue only on real success |

| Transition | Sound family |
|---|---|
| T01 Shared Element | Soft spatial whoosh |
| T02 Mask | Modular mechanical sweep |
| T03 Portal | Deep spatial riser |
| T04 Liquid | Fluid granular sound |
| T05 Exploded | Layered metallic separation |
| T06 Zoom | Increasing spatial resonance |
| T07 Typography | Rhythmic bass pulse |
| T08 Wave | Cinematic bass impact |

UI audio C selective: important menu, project, service, hold, scene and success events; not all hovers, keystrokes or scroll ticks. Sync to normalized progress/events; handle cancellation/re-press, use deliberate reverse cues instead of blindly reversing audio, crossfade between ambience and use cooldown/deduplication so rapid scrub does not layer dozens of effects.

Audio control C: persistent compact mute toggle with visible state and optional panel for Master, Atmosphere and Sound Effects. Default OFF first visit; optional intro invitation ENABLE SOUND / CONTINUE SILENT, nonblocking and no autoplay without user gesture. Restore preference subject to browser playback policy; always honor mute. Pause/fade on hidden tab, resume safely if enabled. Duck/stop on form interaction; no sound prerequisite for any information. Independent reduced-motion/audio preferences. Web Audio API layered mixer: atmosphere, music if approved, transition FX, interaction FX → master gain/limiter → output. Lazy load/decode; avoid blocking hero; release unused resources; fail silently and maintain visual experience. Final sound production, licensing and mastering need validation.

## 10. Mobile & responsive (00.16)

Approved D Adaptive Native Experience, not scaled-down desktop. Device viewport and actual rendering capability are separate inputs. Responsive starting ranges: compact 320–374 px, mobile 375–767, tablet 768–1023, laptop 1024–1439, desktop ≥1440; fluid layout, portrait/landscape and ultrawide. These are starting breakpoints, not hard device classes.

| Scene | Mobile-native direction |
|---|---|
| Intro | Vertical formation/camera; adaptive short fallback, skip and mute invite |
| Hero | Reframed Living Zero, giant vertical text above/below/through object, accessible CTA, touch-friendly hold |
| Work | Horizontal swipe inside gallery, visible next item, readable list/case study, scene-specific vertical composition |
| Decode | Low stable thumb-friendly control, revealed elements above it, no finger blocking important content |
| Services | Cinematic vertical service world + direct list + swipe, temporary Transform |
| About/Philosophy | Layered vertical collage and readable kinetic manifesto |
| Partnership | Two sculptures reframed for portrait |
| Ending | Portal expands centrally, direct form access |
| Contact/Footer | Single-column form, keyboard-safe layout, compact infinite loop |
| Navigation | Fixed top corners, fullscreen menu, no bottom navigation |

Mobile scroll C: native scroll with shorter selective pinned cinematic transforms, no forced horizontal page scrolling or excessive scroll distances. Touch C: touch parallax + ambient movement + optional gyroscope only with permission, off by default and never required. Dedicated swipe regions with axis-intent handling; preserve normal vertical scroll and pinch zoom. No global gesture blocking. Touch feedback replaces cursor/magnetic desktop-specific effects. Safe areas, dynamic browser height, keyboard, orientation changes, responsive timeline rebuild without jumping or losing state. Hybrid input devices must support both pointer and touch.

Quality tiers locked; exact measured thresholds tuned later:

| Tier | Visual effects | Starting render scale target | FPS goal |
|---|---|---|---|
| Ultra | Full 3D, advanced shaders, lighting/reflections, particles | 100% of chosen internal target | ~60 on capable device |
| High | Optimized full 3D, selective advanced effects | 75–100% | ~60 |
| Balanced | Simplified geometry, baked/simple effects, fewer particles | 50–75% | 30–60 |
| Lite | Optimized 2.5D / optional minimal 3D, lightweight interactions | Adaptive | ≥30 when practical |

Never reduce semantic text, controls, business content or access. Automatic default; experience settings in menu: Auto/Ultra/High/Balanced/Lite, Reduced Motion (respect OS), optional Device Motion. Manual settings must not override safety/failure fallback; store preferences appropriately. Quality degradation order: internal render resolution/DPR → particles → shadows/reflections → postprocessing/shaders → geometry/LOD → Lite. Rolling frame-time measurement, hysteresis/cooldown, cautious recovery, no oscillation or abrupt visual jumps. Do not assume device type determines quality; memory/CPU/network hints are advisory. Test real iOS/Android/tablets, mixed inputs and low-end devices; emulation not proof of physical performance.

## 11. Technical architecture (00.17)

### Approved stack and boundaries

Architecture C: Hybrid Cinematic Experience Engine. Rendering C: one shared persistent WebGL Canvas with independently loaded scene modules. Preserve React/Vite foundation and original business backend, introduce TypeScript and libraries progressively after actual compatibility review. No forced React major upgrade, Next.js migration, WebGPU dependency, or unnecessary parallel animation systems. Candidate versions must be verified against manifests, lockfiles, official documentation and commercial-use licensing; React Three Fiber 8 aligns with React 18, 9 with React 19 as a documented planning reference, reverify before installing.

| Layer | Approved direction |
|---|---|
| Application | React + TypeScript + Vite |
| 3D | Three.js, React Three Fiber, Drei |
| Motion | GSAP, ScrollTrigger, Flip; native scrolling first |
| Effects | GLSL shaders, DOM/CSS/SVG, 2.5D where appropriate |
| State | Zustand for shared state; refs/engine for frame-rate state |
| Routing | React Router + deep-link support |
| Audio | Web Audio API |
| Asset authoring | Blender + procedural geometry + AI-assisted visuals + original agency assets |
| Backend | Preserve and extend verified Express/MongoDB/Nodemailer contract |
| Test | Vitest, Playwright, Lighthouse and browser profiling, physical-device QA |
| Hosting | Isolated Git branch and separate Vercel staging |

Do not load Framer Motion alongside GSAP without an actual reason. Do not add Lenis unless native scrolling evaluation demonstrates a need. Confirm package compatibility and lock versions. Preserve original logo, content and functioning APIs. Use semantic DOM for navigation, text, forms, essential content; WebGL for real 3D scenes; synchronized effects layer for distortions, masks and particles. Progressive enhancement means Canvas failure cannot make the site unusable.

### Experience Orchestrator and contracts

| Module | Responsibility / contract |
|---|---|
| Scene Director | Active/adjacent scene, prepare, enter, update, exit, cancel, dispose; lazy imports and transitions |
| Camera Engine | Scene camera presets, paths, target and aspect-aware composition; coordinated ownership |
| Motion Engine | GSAP timelines, normalized progress, interrupt/reverse, lifecycle cleanup |
| Scroll Engine | Native scroll, selective pin/scrub, measurement, resize, direct navigation restoration |
| Interaction Engine | Pointer, touch, keyboard, hold state machine, conflict handling and accessibility |
| Transition Engine | Eight reusable transition families; source/destination and cancellation |
| Audio Engine | Event/progress sync, layered mixer, mute, preferences and lifecycle |
| Quality Engine | Performance sampling, quality tiers, safe fallback, user preferences |
| Asset Manager | Prioritized load, deduplication, reference ownership/cache/eviction, dispose GPU resources |
| Navigation Engine | Routes, history, focus, menu, scene/HUD, direct links |
| Content Contract | Verified campaign/service/agency data, separate from visual engine |

Use a minimal useful foundation first, expand against real vertical slices, not ten overengineered frameworks in isolation. One authoritative progress value per active scene/transition/interaction; camera, model, lighting, type, images, particles, HUD consume that progress. Sound uses event cues and progress-aware controls. Avoid separate competing timelines writing the same properties; resolve priorities when scroll, hold, menu and navigation collide. No React state update every frame. Stop/dispose on unmount and route exit. Test reverse and fast interruption, not just forward playback.

Shared Canvas: only active scene renders continuously when necessary. Adjacent scenes prepare or suspend; overlapping scenes permitted briefly for transitions, bounded memory. Reuse Living Zero and common materials without duplicating GPU objects. Render on demand where static; pause unnecessary work in hidden tabs/offscreen. Use instancing for repeated geometry, optimized textures, precompile/warm shaders when justified. Handle context lost/restored and switch to usable DOM/2.5D fallback if recovery fails. Do not mount six active service canvases or all worlds at startup.

### Target repository organization (not current verified paths)

Preserve actual repository organization where practical (`client`/`Server` were historical names). Within the frontend use modular responsibilities equivalent to:

```
src/
  app/                 # shell, routes, providers
  engine/              # scene, camera, motion, scroll, interaction, transition, quality, assets
  scenes/              # intro, hero, projects, services, about, philosophy, contact, ending
  three/               # models, shaders, materials, camera helpers
  audio/               # mixer, manifests, scene cues
  transitions/         # reusable visual transitions
  interactions/        # hold, cursor, touch, magnetic
  navigation/          # menu, HUD, routing helpers
  components/          # DOM UI
  content/             # verified campaign/service/agency config
  design-system/       # color/type/motion tokens
  accessibility/       # motion, focus, fallback helpers
  lib/                 # API, validation, utilities
  tests/               # unit and integration
public/assets/         # optimized publishable assets
```

Repo-level tests/docs for architecture, design, assets, performance, phase reports. Scene example files: `HeroScene.tsx`, `HeroContent.tsx`, `HeroTimeline.ts`, `HeroCamera.ts`, `HeroInteraction.ts`, `HeroAssets.ts`, `HeroFallback.tsx`, `HeroMobile.ts`, tests. Names are illustrative. Do not blindly move existing files. Content config fields: identity, client, classification, source media, theme, scene type, camera preset, transition preset, verified Decode layers, case study, SEO, fallback. Adding a new project should primarily add content/assets/config; novel art direction may add a new scene variant without modifying core engine. Similarly for services.

### Asset production and approval

Hybrid pipeline: Concept/Art Direction → Modeling (Blender/procedural) → materials/lighting → rig/morph/deconstruction → optimization → GLB/glTF, compressed geometry and KTX2 textures where suitable, LOD variants → in-browser integration → visual/performance review. Retain editable source files and asset attribution/license information. AI-assisted concept art, background and artistic compositions are acceptable with appropriate rights; do not misrepresent generated images as real client/team material. Reference renders are not final assets. No downloaded or copied KPR art.

| Asset family | Required production/inventory |
|---|---|
| Brand & signature | Original logo/vector, Living Zero high-quality/optimized variants, Origin Core, portal geometry, original geometric pattern, particle system |
| Hero | Environment geometry/background architecture, foreground depth, chrome/glass materials, lighting rig, environment maps, desktop/mobile poster/fallback |
| Projects | Original materials for all four campaigns, individual 3D/2.5D elements, verified Decode layers, project cover and case-study/SEO imagery |
| Services | Interface assembly, identity geometry, social content network, organic creative sculpture, camera/lens, marketing network |
| About/ending | Authentic photos or agency material, Creative Wall assets, philosophy compositions, partnership sculpture pair, final portal/core |
| Audio | Brand signature, scene ambience, optional licensed/original music layers, 8 transition sound families, charge/impact/reverse cues, selective UI and success cues |
| Fallback | Responsive posters, 2.5D layers, lightweight project imagery, mobile geometry/textures, reduced-motion compositions |

Prioritize signature asset quality before scaling up. Review browser footage and stills on desktop/mobile, not just Blender beauty renders. Record file sizes, dimensions/geometry, texture compression, source, license, owner, usage and fallback. Do not accept primitive meshes, missing assets, stock placeholders or generic template cards as final.

### Loading and performance

Priority 00 critical shell (logo, semantic text, navigation, CSS, poster, essential fonts); 01 intro/hero engine and minimal 3D assets; 02 prepare Royal Tower/next scene near need; 03 lazy deeper campaign/service scene modules and detail content; 04 optional audio/high-quality textures. Avoid preload of everything; use parallel critical preparation, real progress, timeout/skip/fallback for intro. On slow networks provide immediate readable content, prioritize user-selected scene, abort or deprioritize obsolete loads. Avoid requiring sound or WebGL to show the shell.

| Target | Proposed budget / threshold |
|---|---|
| Initial compressed shell | ≤400 KB total, 250 KB JS+CSS + 150 KB critical fonts/logo/poster |
| Intro assets | ~500 KB additional |
| Hero 3D engine + assets | ~1.5–3 MB additional |
| Individual project world | ~1–2 MB on demand |
| Individual service world | ~0.5–1.5 MB on demand |
| Audio | Optional, lazy; budget after production |
| Desktop capable reference hardware | ~60 FPS |
| Mobile adaptive | ~30–60 FPS |
| LCP | ≤2.5 s |
| INP | ≤200 ms |
| CLS | ≤0.1 |

Engineering targets, not measured V3 results. Define test device/network/cache state, transfer windows and compressed vs uncompressed sizes. Evaluate CWV with field p75 separately for mobile/desktop when real data exists; lab runs are diagnostic, not equivalent to field INP or p75. Measure visible real content readiness and usable interaction separately from intro duration; no masking delay behind loader. Track long tasks, frame-time distribution, CPU/GPU load, memory over extended visits/repeated scene cycles and cleanup. Optimize code splitting, KTX2/LOD, responsive WebP/AVIF, local font subsets/weights, adaptive DPR, instancing and conditional effects. Budget changes require evidence and approval, not silent exceptions.

### Backend and truthful contact delivery

Historical report (not freshly verified): `Server/app.js`, `Server/Models/mesagesModel.js`, `Server/utils/email.js`, `Server/api/index.js`; Express POST `/Api/v1/sendMessage`, fields `name`, `email`, `phoneNumber`, `message`; name 3–50, message 3–500, optional Egyptian mobile, absent `NOT PROVIDED`. Historical flow email then DB write then 201, potentially email delivered before failed save. Backend base default `https://zero-to.vercel.app/Api/v1/sendMessage`, local port 3002; `VITE_CONTACT_ENDPOINT` override. Verify all against actual code, never expose secrets. Historical HTTP 500 was observed specifically on GET `/Api/v1` (read-only health endpoint), NOT a confirmed production POST failure or confirmed root cause. Current POST/storage/email status unknown; previous local tests used transport/persistence substitutes. Verify actual deployment logs/config with permission; ensure staging uses isolated recipient/data and production test sends require owner authorization.

Preserve backwards compatibility for existing clients; add optional `interestedServices`/budget field names only after auditing current contract and selecting names. Validation, server persistence and email template must support new fields. Prevent duplicate submission, handle partial side effects and retries coherently, validate/sanitize input, review spam/rate limits/CORS and secret management. No fake success. Do not silently claim email delivery if backend response semantics only mean acceptance. No private database writes in audit.

### Accessibility and SEO

Target WCAG 2.2 AA with manual and automated review, not a compliance claim before testing. Semantic headings/landmarks, alt text, focus order and visible focus, keyboard navigation, readable contrast, accessible menu/dialogs, accessible forms and status, zoom, reduced motion, alternative to hold/swipe and sound, no essential content dependent on 3D. Reduced motion uses stable compositions and direct links; accessible content must survive WebGL failure. Project URLs shareable and crawlable; metadata, Open Graph, canonical, sitemap, robots, prerender or SSR only as needed after verification (preserve Vite); direct route reload on hosting and browser history tested. Avoid canvas-only content and duplicate accessible text from layered typography.

## 12. Master Implementation Roadmap (approved sequence)

Phase 00 is complete; Phase 01 authorized only as read-only when owner sends phase prompt. All implementation phases await individual authorization. Mobile, accessibility, performance and tests start in Foundation and continue throughout; final dedicated phases harden, not first introduce, these requirements. The following deliverables are intended scope, not claims of completion.

| Phase | Deliverables and acceptance gate |
|---|---|
| 01 — Repository & Asset Audit | Read-only actual repo/branches/SHA, dependencies, frontend/backend, assets and licensing, four campaigns, six services, agency copy, deployment, performance baseline/limits, risks and recommended V3 base. Initial/final state unchanged. Seven reports as response sections: PHASE-01-AUDIT-REPORT, REPOSITORY-BASELINE, ASSET-INVENTORY, CONTENT-INVENTORY, DEPENDENCY-COMPATIBILITY, LEGACY-PROTECTION-REPORT, V3-IMPLEMENTATION-RISKS. Missing verifications explicitly flagged. Owner accepts base before branch creation. |
| 02 — Foundation & Experience Engine | Create isolated V3 branch from approved SHA; app shell, design tokens, routing, minimal scene/lifecycle, shared Canvas, normalized progress, asset manager, hold machine, quality controller, fallbacks. Build/typecheck, integration smoke test, cancellation/disposal, DOM works without WebGL. No final hero claim. |
| 03 — Signature Asset & Art Direction Lab | Living Zero, core, portal, pattern, particle system, chrome/glass, hero environment and lighting, mobile composition and optimized variants. Review source assets, in-browser stills/video and performance. **Artistic gate**: owner accepts visual quality before expansion. |
| 04 — Intro & Hero Vertical Slice | Complete 3.5-second intro, actual readiness, session/skip/sound invite, real 3D hero, pointer/touch, persistent Create, layered type, first Royal Tower transition proof, native mobile/fallback. **Cinematic gate**: high-quality first journey accepted, no placeholder final. Audio events wired for Phase 11; no premature full sound production requirement. |
| 05 — Scroll & Transition Engine | All eight distinct transitions, native hybrid scroll, FLIP, masks, camera, shaders, exploded view, type and energy, reusable progress/cancellation. Demo each, actual examples as scenes become available, fast/reverse/resize/menu stress. No flashes/duplicate shared element. |
| 06 — Projects | Featured Royal Tower, asymmetric archive, routed individual case studies, temporary 1.6-second Decode, four distinct worlds, authentic detail, next/back restoration, mobile direct access. Verify content and all interactions. |
| 07 — Services | Six distinct transforming worlds, cinematic adaptive layout, hybrid scroll/click/swipe, temporary Transform, direct service reading, verified project linkage, Contact preselection. Test rapid switching. |
| 08 — About & Philosophy | Human collage, creative wall, kinetic manifesto, depth/magnetic/connected ideas, partnership sculpture union, transition to Contact. Authentic content and readable calmer rhythm. |
| 09 — Contact & Ending | Cinematic return-to-zero/new portal, real extended optional form, actual API integration, safe retries, verified success-only animation, Infinite Loop footer. Test staging storage/recipient and errors with authorization. |
| 10 — Navigation & Micro-interactions | Final fullscreen preview menu, adaptive HUD, contextual cursor, combined buttons, selected scan/tilt/pulse/focus/status, mobile fullscreen, direct navigation and history/focus. Test menu/route interruption. |
| 11 — Sound | Original/licensed signature, adaptive layered mixer, all scene cues and eight transition families, hold/reverse and success cues, selective UI, opt-in HUD and sliders, mute/visibility failure behavior. |
| 12 — Mobile & Adaptive Experience | Complete native vertical art direction, touch/optional gyro, thumb hold, safe areas/keyboard/rotation, hybrid scroll, all tiers/settings, physical device testing. No lost features in Lite. |
| 13 — Performance, Accessibility & SEO | Measure vs Phase 01 baseline; optimize assets/code/render/audio, extended memory checks, CWV and budgets, accessible alternatives and SEO/direct routes. Document exceptions with evidence and approval. |
| 14 — Full System QA | Entire journey, browser/device matrix, functional/visual/recorded transitions, stress/regression/fallback/security/API checks, real test results. **Production readiness gate**: owner approval, no critical unresolved defects; accepted exceptions documented. |
| 15 — Production Release | Frozen release candidate, independent staging production-like check, final explicit owner release authorization, tag/rollback plan, verified environment/domain/API, post-deploy smoke. Never change legacy or domain without separate permission. |

### Phase 06 subdivisions (approved planning sequence)

06.1 content contract and routing; 06.2 Royal Tower featured campaign; 06.3 Creative Archive; 06.4 Hold to Decode; 06.5 Aghnam Aldera; 06.6 Efreshha w Farfeshha; 06.7 Monstel; 06.8 integration/QA. Phase 04 first transition is a vertical slice, Phase 06 completes the project content/world; avoid rebuilding accepted shared components without review.

### Phase 07 subdivisions

07.1 services engine/content; 07.2 Web Development + Branding; 07.3 Social Media + Creative; 07.4 Media + Marketing; 07.5 Hold to Transform; 07.6 navigation and Contact integration. Cross-phase hooks may be stubbed internally, but no fake public functionality or claims of full integration until real dependencies are complete.

### Phase 01 special authorization and audit checklist

Do not execute from this document alone. The separate Phase 01 prompt specifies read-only boundaries. Audit actual local/remote branch state (cached vs verified), base SHA and changes; use `GIT_OPTIONAL_LOCKS=0` or equivalent read-only inspection; do not checkout/fetch/pull or write reports. Inspect package manifests, lockfiles and dependencies; inventory accessible assets with path, size, format, dimensions, usage, hashes/duplicate candidates, license status, reuse and gaps; inspect original logo and content, project/service records; trace API code/validation/storage/email/CORS/error handling and deployment metadata without secrets; review passive existing site only if safe, no POST/test email, builds or servers; document baseline limits, mobile/SEO/accessibility and architecture gaps. Report evidence as VERIFIED, PARTIALLY VERIFIED, HISTORICAL, INFERRED, NOT VERIFIED. Distinguish confirmed defect from risk. Provide seven reports, checklist, PASS/PARTIAL/BLOCKED, recommended exact base SHA, owner input, next phase recommendation. STOP after report.

## 13. Git/deployment governance

| Branch/environment | Rule |
|---|---|
| `main` | Existing baseline; protected from V3 changes |
| `old-zeroto` | Frozen legacy delivery, no edits or merges |
| `v3-cinematic-experience` | Proposed isolated V3 branch; create only after approved audit/base and Phase 02 authorization |
| `phase/*` | Optional temporary implementation branches within V3 scope, not required for every task |
| Separate Vercel staging | Proposed; verify real configuration and isolate environment/backend data/recipient as needed |
| Existing production | No automatic updates, no domain changes, no shutdown or merges without explicit permission |

No force push or rewriting protected history. Do not assume branch protections or staging already exist. Record exact initial/final SHAs, changed files and diff. Keep release tag and tested rollback plan. Test real production-like API in approved environment before release; production sends only with authorization. Secrets stay in safe environment settings, never committed or printed. Legacy report and reference URLs are historical; audit confirms actual mapping.

## 14. Testing and evidence requirements

Every phase: inspect → scoped plan → implement (only if authorized) → test → demonstrate → review → correct → owner accept/freeze. If earlier accepted work needs change, submit reason, affected contracts, tests and alternatives for approval. Never declare complete from a build alone. For each phase report branch/SHA, scope, changed files, design compliance, real commands/test counts, screenshots and recordings, measured performance with environment, regression evidence, blockers/untested cases, accept/fix/reject recommendation. No invented evidence.

Test levels: TypeScript/lint/build; unit state machines/timeline/validation; integration scene/audio/API/route; Playwright browser E2E; visual stills and recorded motion; performance CPU/GPU/memory/CWV; real devices; staging/production acceptance. If hardware or access unavailable, mark pending; emulation does not substitute for actual device validation.

Device/browser matrix: Windows Chrome/Edge, Firefox, macOS Safari, iPhone Safari, Android Chrome flagship/mid/low-end, iPad/tablet portrait/landscape, touch laptop mixed inputs, ultrawide desktop; compact 320 px through large layouts, zoom and reduced motion. Test cold/warm visits, slow network, missing asset, GPU/context loss, hidden tab/resume, rotation, resize, browser toolbar and mobile keyboard. Stress rapid reverse/forward scroll, menu during transition, multiple hold cancellations/re-press, rapid service switching, route back/forward/deep link, quality changes and long session resource stability. Sound muted/opt-in, repeated events, crossfade and browser restriction fallback. Contact success/failure/invalid/retry, duplicate submission, backend data and real email delivery in approved test environment.

### Final acceptance checklist (all pending implementation)

- [ ] Original Living Zero and cinematic environment approved in browser, not primitive placeholder or animated still sold as real 3D.
- [ ] Intro actual progress, 3.5 s target, skip, once/session, graceful fallback; no forced delay.
- [ ] Hero layered headline, actual 3D, responsive camera, persistent Create, Explore Work and first campaign transition.
- [ ] All eight visually distinct transitions, reversible/interruptible where appropriate; native direct navigation and no scroll hijack.
- [ ] All four actual campaign worlds and independent project URLs; authentic details, archive, swipe/drag/direct access, history restoration.
- [ ] Decode 1.6 s temporary, reveal persists only during pressure; immediate restoration on release; repeat/cancel/keyboard/touch and separate reading.
- [ ] Six distinct service worlds with direct selection, hybrid navigation, temporary Transform and correct optional contact prefill.
- [ ] Human story, manifesto, combined interactions and partnership union, truthful content.
- [ ] Ending portal and accessible extended form, genuine backend success, data retained on failure, success animation only on confirmation; Infinite Loop footer.
- [ ] Navigation, HUD, cursor, buttons, micro-interaction and accessible focus; no hidden controls.
- [ ] Adaptive sound, default off, explicit activation, controls, synchronization, visibility and failure behavior.
- [ ] Mobile-native art direction, thumb controls, safe areas, touch, optional gyro, Auto/Ultra/High/Balanced/Lite and Reduced Motion.
- [ ] Performance targets or explicitly accepted exceptions, verified on defined reference environments; stable resource lifecycle.
- [ ] Semantic content and SEO/deep links; keyboard/screen reader/contrast/zoom and WebGL failure alternatives reviewed.
- [ ] Production build and unit/integration/E2E pass with real results; full journey recordings, regression and real-device tests documented.
- [ ] Legacy branches and existing deployments unchanged; separate staging accepted, rollback plan and explicit release authorization.

## 15. Owner inputs and unresolved items (do not silently invent)

- Actual current repository state, base SHA, dependency versions and staging/production branch mapping.
- Original logo vector/source, official brand and campaign materials, licensing, higher-resolution art, authentic team/studio assets if available, actual case study process/strategy/results and service descriptions.
- Final font family/weights and licensed sources; final brand copy/manifesto based on verified company content; actual service budget labels and legal/contact/social details.
- Production 3D models, shader/artistic quality, camera/scene timings, actual asset size, final audio files and mastering. All must be produced/tested, not assumed supplied by Phase 00.
- Current API behavior, production health, safe test recipient/database and reliability of storage/email; historical GET 500 is not a diagnosis.
- Actual device/performance measurements and accessibility verification, exact quality thresholds and compression targets, validated staging release flow.

## 16. Visual reference index

Primary inspiration: https://kprverse.com/ . Prior report also references motion video https://drive.google.com/file/d/113ph6Do0kiUO6zR8XacMxs7SFNTMN5DE/view . This file does not assert current accessibility of either link. The user supplied a sequence of screenshots during planning. The optional reference archive includes those original screenshots under `references/kpr/` (unchanged), and a historical source report under `references/historical/`. These are inspiration and evidence of the desired visual rhythm, not assets for the ZERO-TO production site.

| Screenshot time suffix | Reference observation | ZERO-TO translation |
|---|---|---|
| 150509 | White minimal loading screen | Real loading progress and restrained origin interface, V3 palette/intro approved separately |
| 150512 | Black/white patterned logo reveal | Original logo-based geometric mask, not copied KPR pattern |
| 150515, 150517, 150527, 150530 | Full-screen character world with huge overlaid kinetic headlines and compositional changes | Original cinematic environment and giant layered type, no character/image reuse |
| 150535, 150537, 150539, 150543 | Hero visual shrinks into cropped, angled images; asymmetric white editorial layout | Royal Tower shared-element transformation into Creative Archive |
| 150546 | Full-screen landscape with atmospheric depth | Original environments, camera and depth |
| 150548 | Patterned transition | Brand-specific geometric wipe |
| 150551 | Large vertical typography and overlapping image layout | Kinetic editorial type and campaign layers |
| 150553 | Perspective/coverflow-style image sequence | Draggable/swipable campaign gallery, adapted for four projects |
| 150556, 150559 | Cinematic world and interactive target context | Original world and hold interaction concept |
| 150607, 150623, 150628 | World changes into layered technical reveal, vertical title and floating information panels | Temporary Hold to Decode: charge, deconstruct, reveal authentic creative elements, release to restore |

Images are snapshots, not proof of exact timing, implementation or underlying technology. The user's stated preference is for the transformative press-and-hold effect and the overall cinematic continuity. Do not copy KPR's visual assets or interface wholesale. No external inspiration supersedes the locked ZERO-TO decisions.

## 17. Mandatory stop and phase status

Phase 00: **CLOSED — 17/17 approved.** Master plan approved. V3 implementation: **0/15 subsequent phases completed**, no actual V3 work has been performed by this document. Next: Phase 01 read-only audit using the separate phase prompt. Only the owner may authorize Phase 02 or release. Keep this specification unchanged as the reference; log later approved amendments separately with date and decision, never silently rewrite history.

**INSPECT. VERIFY. DOCUMENT. REPORT. STOP.**
