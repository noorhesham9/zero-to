# Phase 02.6 — Responsive and Accessibility Audit

**Result: PASS for automated and scripted checks. Screen readers: NOT VERIFIED.**

## 1. Responsive layout

| Check | Result |
|---|---|
| Widths | 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1366, 1440 and 1920 px |
| Landscape phones | 844 × 390 and 667 × 375 px, normal text size (`shell.spec.js`); emulated |
| Text size | 100 % and 200 % |
| Horizontal overflow | none in 168 checks |
| Regression test | five widths with 200 % text in `shell.spec.js` |

**Corrected defect (C8).** With 200 % text, pages at 320, 360 and 768 px were up to 42 px too wide. At normal text size, 55 compared page layouts are identical before and after the correction.

At 320 px with 200 % text some long words break inside the word. This is readable; final typography (Phase 03) should review it.

## 2. Automated accessibility

axe-core 4.14.1, WCAG A and AA rules, installed outside the repository.

| Area | Violations |
|---|---|
| 7 public states on desktop, including the 404 page | none |
| Open showreel, desktop and mobile | none |
| Open mobile menu | none |
| Contact form error state, desktop and mobile (answers mocked) | none |
| Mobile routes | none |
| Asset lab and composition lab, also after context loss | none |
| Hold lab and integrated lab | 3 × colour contrast: result texts that are deliberately dimmed until a hold completes |

The two lab findings are diagnostics-only and were not changed. Phase 03 must not hide required content this way.

**Needs a person:** axe cannot judge text over images or gradients, and it asks for a check of the showreel captions. These items were reported as "needs review", not as passed.

## 3. Keyboard and interaction

| Check | Result |
|---|---|
| Tab order on home, `/work` and a project page | 28, 15 and 13 stops; starts with "Skip to main content" |
| Visible focus indicator | present at every stop |
| Focus outside the visible area | none |
| Menu and dialogs: focus, Escape, focus return | PASS (`home.spec.js`, `shell.spec.js`) |
| Hold interactions by keyboard, and alternatives without holding | PASS (`hold.spec.js`) |
| Reduced motion | PASS; no essential content depends on motion |
| Menu latency, emulated 4× CPU slowdown | worst event 56 ms |

## 4. Not verified

| Item | Status |
|---|---|
| NVDA, JAWS, VoiceOver, TalkBack | NOT VERIFIED |
| Physical phones, safe areas, on-screen keyboard | NOT VERIFIED |
| Windows high-contrast mode with a person | NOT VERIFIED |
| Contrast over final live scenes | DEFERRED to Phase 03 and later |
