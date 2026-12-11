# Phase 02.2 — Acceptance Checklist

Statuses: PASS (evidence attached), PARTIAL, FAIL, NOT VERIFIED. Evidence refers to the reports in this folder and to commits `234297d`, `5f80f85` and `655c57a`. Totals were recounted mechanically from this table (§ Totals).

| # | Section | Requirement | Status | Evidence |
|---|---|---|---|---|
| 1 | A | Old process identities verified | PASS | TOOLING-HARDENING-REPORT.md §1 (command line, cwd, port, parent, start time, served bundle) |
| 2 | A | Only authorized obsolete processes stopped | PASS | 2 stale ZERO-TO previews plus their esbuild children, by exact PID after re-verification; nothing else |
| 3 | A | In-place npm ci verified | PASS | exit 0 three times, lockfile unchanged; once retried after stopping my own servers (AUTOMATED-REGRESSION-TESTING.md §1) |
| 4 | A | ESLint updated within compatible version 9 | PASS | 9.17.0 → 9.39.5 |
| 5 | A | TypeScript linting active | PASS | typescript-eslint 8.75.0; negative control produced 3 expected errors |
| 6 | A | Dependency tree valid | PASS | `npm ls` exit 0 |
| 7 | A | Security findings recorded | PASS | 2 low → 0 (GHSA-xffm-g5w8-qvg7); no `--force` |
| 8 | B | Persistent application shell exists | PASS | AppShell layout route; e2e header-node persistence |
| 9 | B | New architectural modules are typed | PASS | all new `src` modules are `.ts`/`.tsx`; `tsc` exit 0 |
| 10 | B | Content and presentation separated | PASS | `content/*.ts` + `contracts.ts`; features read typed exports |
| 11 | B | Existing functionality preserved | PASS | home.spec.js and contact.spec.js green on desktop and mobile |
| 12 | B | No unnecessary architectural duplication | PASS | one router, one dialog primitive, one token file; old tree removed |
| 13 | B | No premature engine implementation | PASS | scene host empty; no scene, store or animation code |
| 14 | C | Homepage route works | PASS | routing.spec.js deep links |
| 15 | C | Work archive route works | PASS | routing.spec.js archive test |
| 16 | C | All four project routes work | PASS | routing.spec.js (4 slugs) |
| 17 | C | Local deep links work | PASS | `page.goto` on all 6 public paths, status 200 (vite preview fallback) |
| 18 | C | Refresh works | PASS | `page.reload()` on a project route |
| 19 | C | Back and Forward work | PASS | goBack ×2 / goForward |
| 20 | C | Cross-route navigation works | PASS | `/work` → `/#services`, `/#about`, `/#contact` with focus |
| 21 | C | Section anchors work | PASS | first-load hash test for 6 anchors (after scroll-key fix) |
| 22 | C | Unknown routes handled | PASS | 4 unknown paths → Not found, URL kept |
| 23 | C | Basic scroll behaviour verified | PASS | archive position restored on Back; new page at top |
| 24 | C | Page titles appropriate | PASS | per-route titles asserted |
| 25 | D | Semantic DOM independent of rendering engine | PASS | full content with no renderer; LAYER-AND-STACKING-CONTRACT.md |
| 26 | D | Future Canvas mount boundary available | PASS | `#scene-host` |
| 27 | D | Visual layers have predictable responsibilities | PASS | layer table + z-token order unit test |
| 28 | D | Empty layers do not block interaction | PASS | `pointer-events: none`; elementFromPoint e2e |
| 29 | D | Modals appear correctly | PASS | native top layer; e2e `:modal`, inert background; images 4 and 10 |
| 30 | D | No Canvas implementation | PASS | 0 `<canvas>` (e2e); no three/R3F/Drei imports |
| 31 | D | No active WebGL context | PASS | instrumented getContext: 0 calls |
| 32 | E | Exact approved six primitive colors | PASS | unit test on tokens.css |
| 33 | E | Semantic tokens | PASS | 21 tokens × 3 themes resolve (unit) |
| 34 | E | Scoped theme support | PASS | origin, editorial and cobalt scopes plus `data-accent`; specimen |
| 35 | E | Typography roles | PASS | 11 `--type-*` roles (unit) |
| 36 | E | Fluid scale | PASS | clamp() roles with spec maxima (unit) |
| 37 | E | Spacing tokens | PASS | `--space-1…10` and gutters (unit) |
| 38 | E | Responsive layout tokens | PASS | container, reading width, header height, safe-area, viewport-height |
| 39 | E | Control-state foundation | PASS | hover, active, focus-visible, disabled, busy; specimen |
| 40 | E | Appropriate tested contrast | PASS | 48/48 pairs (DESIGN-TOKEN-SPECIFICATION.md §5) |
| 41 | E | No unapproved final typography selection | PASS | system stacks only; no font files or requests |
| 42 | F | Four verified projects retained | PASS | unit: names and order |
| 43 | F | Six services retained | PASS | unit + e2e |
| 44 | F | Content contracts typed | PASS | `contracts.ts` |
| 45 | F | Original philosophy preserved | PASS | "Our Customers Are Our Partners" (unit + e2e) |
| 46 | F | Original logo preserved | PASS | `Zero-To-logoWhite.svg` unchanged, loads (e2e) |
| 47 | F | Original campaign assets preserved | PASS | 4 JPEG originals present (unit) and 4 WebP thumbnails load (e2e) |
| 48 | F | Unsupported claims not reintroduced | PASS | unit claim list |
| 49 | F | Missing information documented | PASS | CONTENT-CONTRACTS-AND-PROVENANCE.md §6 and §8 |
| 50 | F | No fabricated metrics | PASS | unit: no %, N+, prices, e-mail, phone |
| 51 | F | Pricing absent | PASS | unit (content and source tree) + e2e (page and assets) |
| 52 | G | Main landmark | PASS | single `main#main` on 4 routes |
| 53 | G | Skip link | PASS | first Tab, Enter focuses main |
| 54 | G | Keyboard navigation | PASS | Tab order, Enter on disclosure, Escape on dialogs |
| 55 | G | Visible focus | PASS | computed 2 px outline (e2e); images 3, 11a, 11b |
| 56 | G | Accessible menu | PASS | button ARIA + named modal dialog (e2e) |
| 57 | G | Escape dismissal | PASS | menu and showreel |
| 58 | G | Focus restoration | PASS | to the opener after close |
| 59 | G | Appropriate route focus | PASS | h1 or hash target after navigation; announcer |
| 60 | G | Appropriate heading structure | PASS | one h1 per route; h2/h3 hierarchy asserted on home and archive |
| 61 | G | Reduced-motion verification | PASS | emulated: durations 0.01 ms, sticky off |
| 62 | G | Usable form controls | PASS | labels, native validation, status (contact e2e) |
| 63 | G | Meaningful image alt text | PASS | "… campaign artwork" (unit + e2e) |
| 64 | H | Compact mobile verified | PASS | 320×640 sweep (Chromium emulation) |
| 65 | H | Standard mobile verified | PASS | 375×812, 390×844 and the Pixel 7 project (emulation) |
| 66 | H | Tablet verified | PASS | 768×1024 (emulation) |
| 67 | H | Laptop verified | PASS | 1024×768 (emulation) |
| 68 | H | Desktop verified | PASS | 1440×900, 1920×1080 (emulation) |
| 69 | H | Mobile landscape checked | PASS | 844×390, 667×375 (emulation) |
| 70 | H | No unintended horizontal overflow | PASS | 9 viewports × 4 routes, plus 200 % text (after fix) |
| 71 | H | No clipped essential content | PARTIAL | screenshot review at 5 sizes only; no automated clipping detection |
| 72 | I | Existing project images work | PASS | thumbnails and originals load (e2e) |
| 73 | I | Existing services remain readable | PASS | e2e disclosure + image 9c |
| 74 | I | On-demand showreel works | PASS | e2e: no video before open; mounts and unmounts |
| 75 | I | Contact form works under mocked tests | PASS | 6 contact tests × 2 projects |
| 76 | I | No production contact requests | PASS | network guard: 0 external requests |
| 77 | I | Verified footer links preserved | PASS | e2e hrefs and new-tab notice |
| 78 | I | Existing useful regression coverage preserved | PASS | all 02.1 assertions kept (AUTOMATED-REGRESSION-TESTING.md §2) |
| 79 | J | Initial bundle measured | PASS | 91.62 kB gzip-9 JS+CSS |
| 80 | J | Route chunk loading measured | PASS | 0 dynamic chunks (eager routes, justified); specimen excluded |
| 81 | J | Significant changes explained | PASS | react-router attribution; re-baseline with history (owner acceptance pending) |
| 82 | J | No eager Three.js | PASS | bundle gate + source search |
| 83 | J | No eager R3F or Drei | PASS | bundle gate |
| 84 | J | No eager GSAP | PASS | bundle gate |
| 85 | J | No eager future experience store | PASS | zustand absent from the initial graph |
| 86 | J | No testing dependencies in production bundle | PASS | bundle gate |
| 87 | J | No unnecessary initial video download | PASS | e2e initial-request test: 0 video |
| 88 | K | Phase 02.1 owner acceptance recorded | PASS | PHASE-02.1-OWNER-ACCEPTANCE.md (42/2/0/5 = 49 recounted) |
| 89 | K | Roadmap updated | PASS | 02.1 accepted with conditions; 02.2 delivered, awaiting owner acceptance |
| 90 | K | All sixteen required reports created | PASS | this folder (16 files) |
| 91 | K | Visual evidence captured | PASS | 17 images (VISUAL-REVIEW-AND-EVIDENCE.md) |
| 92 | K | Design-system specimen provided | PASS | dev-only `/__design-system`; image 10 |
| 93 | K | Actual test results recorded | PASS | AUTOMATED-REGRESSION-TESTING.md |
| 94 | K | Remaining risks recorded | PASS | REMAINING-RISKS-AND-DEFERRED-WORK.md |
| 95 | K | Checklist totals correct | PASS | mechanical recount below |
| 96 | L | Backend unchanged | PASS | identical fingerprints |
| 97 | L | Old-zeroto unchanged | PASS | identical fingerprints |
| 98 | L | No GitHub push | PASS | ls-remote unchanged |
| 99 | L | No Vercel operations | PASS | none performed |
| 100 | L | No deployment | PASS | none performed |
| 101 | L | No new branches | PASS | `main`, `old-zeroto` only |
| 102 | L | No additional worktrees | PASS | same two |
| 103 | L | Original Master Specification unchanged | PASS | SHA-256 `093d1c73…7d61` |
| 104 | L | No Phase 02.3 implementation | PASS | no canvas, scene, lifecycle or renderer code |
| 105 | X | Real-device verification (iOS/Android) | NOT VERIFIED | not available; Chromium emulation only |
| 106 | X | WebKit/Safari and Firefox | NOT VERIFIED | only Chromium installed and tested |
| 107 | X | Screen-reader verification | NOT VERIFIED | not performed |
| 108 | X | Production hosting deep links (SPA rewrite) | NOT VERIFIED | no rewrite configured; deployment out of scope (risk R1) |
| 109 | X | Safe-area insets effective on notched devices | NOT VERIFIED | `viewport-fit=cover` not enabled; tokens inert |
| 110 | X | Lighthouse / Web Vitals | NOT VERIFIED | not run |

X = additional honesty items not in §32 but relevant to acceptance.

## Totals

Recount command (numbered rows only): `awk -F'|' '$2 ~ /^ *[0-9]+ *$/ {gsub(/^ +| +$/,"",$5); n[$5]++; t++} END {for (k in n) print k, n[k]; print "TOTAL", t}' PHASE-02.2-ACCEPTANCE-CHECKLIST.md`

PASS 103 · PARTIAL 1 · FAIL 0 · NOT VERIFIED 6 · **TOTAL 110**

## Conditions for acceptance

1. The bundle re-baseline (53.13 → 91.62 kB gzip-9, caused by the approved React Router foundation) is accepted by the owner.
2. Item 71 (PARTIAL) and items 105–110 (NOT VERIFIED) are accepted as open verification debt, carried to later phases.
3. Before any deployment of this shell, an SPA rewrite and a 404 strategy are authorized and added (R1, R2).
