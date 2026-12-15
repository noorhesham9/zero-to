# Phase 02.6 — Lighthouse and Web Vitals Report

**Result: PASS (local lab measurements).** 36 valid runs: 6 routes, mobile and desktop, 3 runs each.

## 1. Configuration

| Item | Value |
|---|---|
| Lighthouse | 13.8.0, temporary installation outside the repository |
| Browser | installed Chrome, headless |
| Target | production build served by `vite preview` on this computer |
| Mobile profile | Lighthouse default: simulated slow 4G and 4× CPU slowdown |
| Desktop profile | Lighthouse desktop preset |
| Cache | cold: Lighthouse clears the storage before each run |
| Date, build | 2026-12-15, final production source of this phase |
| Machine load | no other test running |

## 2. Results

Median, with the range of the three runs in brackets. Times in milliseconds.

| Route | Profile | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| home | mobile | 100 (100–100) | 100 | 100 | 92 | 758 (757–761) | 758 (757–761) | 2 (1–10) | 0.000 |
| home | desktop | 100 (100–100) | 100 | 100 | 92 | 207 (207–207) | 207 (207–207) | 0 (0–0) | 0.000 |
| work | mobile | 99 (99–99) | 100 | 100 | 92 | 758 (758–759) | 2185 (2185–2186) | 0 (0–6) | 0.000 |
| work | desktop | 100 (100–100) | 100 | 100 | 92 | 207 (207–209) | 469 (469–472) | 0 (0–0) | 0.000 |
| royal-tower | mobile | 99 (98–99) | 100 | 100 | 92 | 755 (755–756) | 1958 (1958–1958) | 0 (0–115) | 0.000 |
| royal-tower | desktop | 100 (100–100) | 100 | 100 | 92 | 205 (205–205) | 427 (427–428) | 0 (0–0) | 0.000 |
| aghnam-aldera | mobile | 99 (99–99) | 100 | 100 | 92 | 755 (755–756) | 2032 (2032–2034) | 0 (0–0) | 0.000 |
| aghnam-aldera | desktop | 100 (100–100) | 100 | 100 | 92 | 206 (205–207) | 428 (428–430) | 0 (0–0) | 0.000 |
| efreshha | mobile | 100 (100–100) | 100 | 100 | 92 | 756 (755–757) | 1883 (1882–1885) | 2 (0–23) | 0.000 |
| efreshha | desktop | 100 (100–100) | 100 | 100 | 92 | 205 (205–206) | 428 (427–428) | 0 (0–0) | 0.000 |
| monstel | mobile | 99 (99–99) | 100 | 100 | 92 | 755 (755–755) | 1957 (1957–1958) | 0 (0–0) | 0.000 |
| monstel | desktop | 100 (100–100) | 100 | 100 | 92 | 205 (205–205) | 428 (427–428) | 0 (0–0) | 0.000 |

## 3. Findings

| Finding | Assessment |
|---|---|
| SEO 92 on every route | the `robots.txt` audit: no such file exists, and a local preview answers with the HTML page. A real file belongs to the authorized deployment and SEO work, not to this phase. |
| Unused JavaScript | framework code; the initial entry is far below its budget |
| Image delivery | existing campaign images without responsive variants; final images come later |

## 4. Limits

- These are laboratory values of a page without final 3D scenes, fonts or media. They will change in Phase 03 and later.
- TBT is not INP. INP and the 75th percentile need real visitors: **DEFERRED** until a production release.
- A separate timing profile of the laboratories (time to ready, variant swap, recovery time) was **not measured**: NOT VERIFIED. Measured related values: worst menu event 56 ms with emulated 4× CPU slowdown; hardware frame times in HARDWARE-GPU-VERIFICATION.md. Phase 03.8 should profile the real scenes.
- Diagnostic laboratories are excluded. They are not part of the public site.
- The local server sends no production cache headers and no CDN is involved.
