# Phase 02.2 — Accessibility Foundation

Target: WCAG 2.2 AA as a foundation. This report does **not** claim conformance. Automated checks cover the items listed; no screen-reader, real-device or full manual audit was performed.

## 1. Semantic architecture

- Exactly one `header` (banner), one `main#main`, one `footer` (contentinfo) and one `h1` per route. This is e2e verified on `/`, `/work`, `/work/royal-tower` and an unknown path.
- Heading order: homepage h1 "THIS IS OUR WORLD" → h2 per section → h3 per campaign and Philosophy; archive h1 "Work" → h2 per project; project page h1 = project name.
- Navigation landmarks are labelled: "Main navigation", "Social profiles", "Project navigation".
- Lists use `ul role="list"` where list styling is removed; project facts use `dl`.

## 2. Keyboard interaction

- The first Tab reaches "Skip to main content", which becomes visible on focus. Enter moves focus to `main` (e2e).
- All controls are native links, buttons, `details/summary` or form fields; there are no click handlers on non-interactive elements.
- Service disclosures toggle with click and Enter (e2e).
- The menu and the showreel close with Escape (e2e).

## 3. Focus management

- Visible focus: `:focus-visible` uses a 2 px solid outline in `--color-focus` with a 4 px offset (e2e checks style ≠ none and width ≥ 2). Focus colour against the theme background: origin 16.91:1 (Energy Lime), editorial 4.93:1 (Signature Cobalt), cobalt 4.61:1 (Energy Lime); all ≥ 3:1 (DESIGN-TOKEN-SPECIFICATION.md §5).
- Route changes: focus goes to the hash target, else the h1, else main (never on first load); see ROUTING-AND-NAVIGATION-CONTRACT.md §7.
- Dialogs: focus moves into the dialog ("Close menu" is focused on open) and returns to the opener on close (e2e for the menu and the showreel).

## 4. Menu and dialog accessibility

- The toggle is a `button` with `aria-expanded`, `aria-controls="site-menu"` and `aria-haspopup="dialog"`.
- Native `showModal()`: the dialog is named ("Site menu" / "Showreel" via `aria-labelledby`), the background is inert (e2e confirms `:modal` and that a point behind it resolves inside the dialog), scroll is locked while open and restored afterwards (e2e), and it closes on Escape, the close button or navigation (e2e).

## 5. Route announcements

A visually hidden `role="status" aria-live="polite"` region announces the new document title after a client-side path change (e2e checks its text). Behaviour in real screen readers (NVDA, JAWS, VoiceOver, TalkBack) is **not verified**.

## 6. Reduced motion

`prefers-reduced-motion: reduce` collapses every duration token to 0.01 ms and disables the retained sticky campaign stacking (`position: static`). Both are e2e verified with emulation. The showreel never autoplays: it is mounted only when the user opens it.

## 7. Contrast

48/48 token pairs pass (text ≥ 4.5:1, UI and focus ≥ 3:1); details are in DESIGN-TOKEN-SPECIFICATION.md §5. Status messages never rely on colour alone (text plus marker). Text over the hero gradient and over artwork is not covered by token tests.

## 8. Touch targets

`--touch-target` is 44 px. Pills are at least 48 px tall, `IconButton` at least 44×44 px, menu links are large display text, and form fields are 48 px high. Inline desktop navigation links are smaller (technical labels), but they are shown only at ≥ 768 px. This was not measured on every element, and the mobile-only targets were not measured on real devices.

## 9. Forms (contact)

Visible labels bound to inputs, native `required` and `type="email"` validation (invalid input is stopped before any request; e2e), the optional phone field labelled as optional, a `role="status"` message region, inputs kept on error, and the button disabled with "Sending…" while pending (e2e).

## 10. Images

Campaign artwork has descriptive alt text ending in "campaign artwork" (unit and e2e). The logo in the header link is labelled "Zero To home". The decorative hero logo and glyphs are `aria-hidden` or have empty alt.

## 11. Actual verification summary

| Check | Method | Result |
|---|---|---|
| Landmarks, single h1 | e2e, 4 routes × 2 projects | pass |
| Skip link | e2e | pass |
| Focus visible | e2e (computed outline) | pass |
| Menu dialog semantics, Escape, focus return, scroll lock, inert background | e2e (mobile project) | pass |
| Route focus and announcement | e2e | pass |
| Reduced motion | e2e (emulated media) | pass |
| Contrast | unit (token computation) | 48/48 pass |
| 200 % text size, no horizontal overflow | e2e | pass after fix |
| Screen readers | — | NOT VERIFIED |
| Real devices (iOS/Android) | — | NOT VERIFIED |
| Automated rule engine (e.g. axe) | — | not run (no new dependency was approved for it) |

## 12. Remaining limitations

No screen-reader or real-device testing; no axe-style automated audit; contrast over imagery is not verified; the not-found page cannot return HTTP 404 from a static host; `viewport-fit=cover` is not enabled (safe-area tokens inert); the "Back to top" link moves to `#main`, which is focusable by design.
