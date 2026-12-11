# Phase 02.1 — Automated testing foundation

## 1. Tools

| Tool | Version | Scope |
|---|---|---|
| Vitest | 5.1.2 | Unit tests in Node (`tests/unit/**/*.test.{ts,js}`), through the Vite pipeline |
| Playwright Test | 1.66.0 | Browser tests (`tests/e2e/*.spec.js`), **Chromium only** (Chrome for Testing 160.0.8195.19, playwright build 1259) |

Generated output (`client/test-results/`, `client/playwright-report/`, `client/reports/`, `coverage/`, `blob-report/`) is git-ignored and was not committed.

## 2. Unit tests: `npm run test`, 14 tests, exit 0

| File | Tests | What it proves |
|---|---|---|
| `tests/unit/campaign-data.test.ts` | 6 | Exactly the 4 original campaigns, in order.<br>Ids are unique and URL-safe.<br>All required fields are non-empty.<br>Each campaign has a distinct bundled WebP image (asset import resolved by Vite).<br>Alt text describes the artwork.<br>None of the 5 unsupported outcome claims removed in Phase 02.0 has returned. |
| `tests/unit/foundation-dependencies.test.ts` | 8 | **Tooling smoke checks only.** Exact installed versions; React 18 server render; three.js maths and geometry without a renderer (`REVISION` 173); R3F 8 exports resolve; Drei 9 loads (dynamic import); GSAP tween (linear) with ScrollTrigger and Flip registered; Zustand 5 vanilla store; React Router 7 `matchPath`. |

**Resolution vs execution.**

- Every listed package was both resolved and executed in Node.
- R3F's `Canvas` and Drei's components were only **resolved and loaded**, not rendered.
- No WebGL context was created, and ScrollTrigger was registered without a scrolling page.
- This is **not** evidence of browser 3D or animation behaviour.

The test file is outside `src`. The bundle analysis confirms that none of these packages reaches the production build.

## 3. Browser tests: `npm run test:e2e`, 32 passed, 2 skipped, exit 0

### Server

Defined in `playwright.config.js`:

- Playwright's `webServer` runs `npm run build && npx vite preview --host 127.0.0.1 --port 4317 --strictPort`, with `reuseExistingServer: false`.
- Port 4317 was verified free before the first run.
- Playwright stops the server after each run. Afterwards `netstat` shows **no listener** on 4317, only closed `TIME_WAIT` client sockets.
- The pre-existing servers on 4173 (PID 26100) and 5173 (PID 39576) were not reused, stopped or modified.

### Projects

| Project | Device | Notes |
|---|---|---|
| `chromium-desktop` | "Desktop Chrome" (1280×720) | |
| `chromium-mobile` | "Pixel 7" (412×839, touch, mobile UA) | **Viewport emulation in Chromium.** Not a real device, not Safari/WebKit, not Firefox. |

### Network guard (`tests/e2e/fixtures.js`, applied to every test automatically)

- Requests outside `http://127.0.0.1:4317` are **aborted in the browser** and recorded. Any such attempt fails the test.
- Local responses ≥ 400 and failed local requests fail the test. The exception is cancelled `.mp4` range requests when the showreel closes.
- Uncaught page errors fail the test.

### Required smoke checks

| # | Required check | Test (file › name) | Desktop | Mobile |
|---|---|---|---|---|
| 1 | Homepage loads | baseline › homepage loads with the original logo and title | Pass | Pass |
| 2 | No page errors | fixture `pageErrors` assertion, every test | Pass | Pass |
| 3 | Logo renders | baseline › homepage loads… (both logo images decoded, `naturalWidth > 0`) | Pass | Pass |
| 4 | All sections render | baseline › renders every baseline section with its original heading | Pass | Pass |
| 5 | 4 campaigns | baseline › lists the four campaigns… | Pass | Pass |
| 6 | Images load on scroll | same test. The "no `src` before approach" assertion runs only when `#work` starts > 300 px below the viewport. It does on desktop; on the mobile viewport the section starts inside the observer margin. | Pass | Pass |
| 7 | 6 services | baseline › shows the six original services and opens a disclosure | Pass | Pass |
| 8 | Anchors work | baseline › navigation anchors move to their sections | Pass | Pass |
| 9 | Mobile menu opens/closes | baseline › mobile menu opens, closes on Escape and returns focus (incl. outside press) | Skipped (no toggle at desktop width) | Pass |
| 10 | Escape closes and returns focus | same | Skipped | Pass |
| 11 | Service disclosure opens | baseline › shows the six original services… | Pass | Pass |
| 12 | Showreel opens and closes | baseline › showreel opens on demand and unmounts the video when closed | Pass | Pass |
| 13 | Video mounted only when needed | same (0 `<video>` before open and after close) | Pass | Pass |
| 14 | Contact fields render | baseline › contact form renders the existing fields | Pass | Pass |
| 15 | No Pricing | baseline › Pricing is absent from the page and the build | Pass | Pass |
| 16 | No overflow on mobile | baseline › no horizontal overflow at the tested viewport | Pass | Pass |
| 17 | Reduced motion | baseline › reduced motion › sticky campaign stacking is disabled… | Pass | Skipped (sticky layout applies only at ≥ 840×680) |
| 18 | No failed local asset requests | fixture `failed` assertion, every test | Pass | Pass |

### Mocked contact tests: FRONTEND MOCKED CONTRACT TESTS — NOT LIVE BACKEND VERIFICATION

File: `tests/e2e/contact.spec.js`.

- `page.route()` answers every request to `https://zero-to.vercel.app/Api/v1/sendMessage` **inside the browser**.
- The guard aborts and fails on any other external request.
- **No request reached the production Contact API, and no email was sent.**
- Data is synthetic: `visitor@example.test`.

| Test | Asserts | Desktop | Mobile |
|---|---|---|---|
| success | One POST with exactly `{name, email, message, phoneNumber:""}`; status "Message sent. We’ll be in touch."; form reset | Pass | Pass |
| server error (500) | Server message shown in `role="status"`; input preserved; button re-enabled | Pass | Pass |
| non-success body (200 + `status:"fail"`) | Treated as failure; input preserved | Pass | Pass |
| network failure | "We couldn’t reach the server. Please try again."; input preserved | Pass | Pass |
| duplicate submission | Button disabled and "Sending…"; two extra programmatic `requestSubmit()` calls during a pending request still produce exactly **1** request | Pass | Pass |
| invalid input | Native validation blocks submission; **0** requests; status empty | Pass | Pass |

**Not covered:**

- The real backend: its HTTP 500, MongoDB and email delivery.
- Screen-reader announcement of the status. Only the `role="status"` semantics are checked.

## 4. Test fixes during this phase

The first run had 4 failures, all on mobile and all **test** errors (the app was not changed):

- The lazy-image precondition was wrong for a short layout (1 test).
- The menu button's accessible name changes from "Menu" to "Close" (1 test).
- The empty status paragraph is `display:none` on small screens, so it is not in the accessibility tree (2 tests).

The selectors and preconditions were corrected and the second and final runs passed.

## 5. Not verified

- Real devices, Safari/WebKit, Firefox.
- Visual and pixel acceptance.
- Screen-reader output.
- Performance under CPU or network throttling.
- WebGL.
