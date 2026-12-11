# Phase 02.1 — Pricing removal report

| Item | Value |
|---|---|
| Owner decision | **REMOVE** (Phase 02.1 prompt §10) |
| Decision record | [`docs/decisions/2026-12-11-PRICING-SCOPE-DECISION.md`](../../../decisions/2026-12-11-PRICING-SCOPE-DECISION.md) |
| Removal commit | `e24566877f25d030f10bd1fd859aac4c01483614` |
| Pricing in the running app before 02.1 | Not mounted (unmounted in Phase 02.0), but its code, assets and packages were still in the repository |

## 1. Archive before removal

External backup: `C:\workspace\zero-to-backups\phase-02.1\20261211-221712\`

- `files/` holds a byte-for-byte copy of each removed file.
  - Each copy was compared with its Git blob at `301cf6f` using `git hash-object` (all equal).
  - Text files are working-tree copies, so they may have CRLF line endings.
- `zero-to-518bc68..301cf6f.bundle` is an incremental Git bundle. Its prerequisite is the Phase 02.0 all-refs bundle.
- `SHA256SUMS` has 20 entries; `sha256sum -c` passes.
- `MANIFEST.md` and `RECOVERY.md` are included.

**Restoration test:** in a scratch bare repository I fetched the Phase 02.0 bundle, then the 02.1 incremental bundle.

- `main` resolved to `301cf6f`.
- `MoonPricing.png` and `Zero-To Plans.pdf` extracted from it match the backup checksums.

| Archived file | Bytes | SHA-256 | Git blob (`301cf6f`) |
|---|---|---|---|
| `client/src/components/Pricing/Pricing.jsx` | 7,431 | `64f29a4b…0c334b` | `bf3a1f61` |
| `client/src/components/Pricing/pricing.css` | 6,807 | `b6a69cf3…f77eb` | `0251f0cf` |
| `client/public/MoonPricing.png` | 3,037,581 | `5294af46…752abc` | `90f7ba72` |
| `client/public/marsPricing.png` | 2,588,334 | `47edd746…023caf` | `ed6ff4c8` |
| `client/public/jubiterpricing.png` | 2,966,777 | `fe70416e…a01fa` | `676491f3` |
| `client/public/PricingbackG.jpg` | 269,277 | `69e1d393…dd822` | `b187d66b` |
| `client/src/assets/Zero-To Plans.pdf` | 13,992,385 | `9de58af1…0e301` | `ccc03bcc` |

The two text files are CRLF working-tree copies; their SHA-256 values are of those bytes. The Git blob IDs identify the committed content.

## 2. Removed

- Component and styles: `Pricing.jsx`, `pricing.css`.
- Assets: the four public images and the plans PDF (about 22.9 MB in total).
- Packages used only by Pricing: `@mui/material` (with `@emotion/*`), `motion`, `swiper`.
- References: none remained in `App.jsx`, `Header.jsx`, `index.html`, CSS or configuration (`grep -rni pricing client/src client/index.html client/*.js` returns nothing).

## 3. Verification

| Check | Result |
|---|---|
| Build after removal | exit 0; same output hashes as the baseline (Pricing was already unmounted, so the shipped JS/CSS did not change) |
| `dist` size | 26.36 MB → 17.50 MB (the four public pricing images, 8.86 MB, are no longer copied; the PDF was never emitted because nothing imported it) |
| Browser test "Pricing is absent from the page and the build" | Passes in Chromium desktop and mobile: no "pricing" text, no `#pricing`, and the four former image URLs no longer return an image |
| Navigation | Header never linked to Pricing since Phase 02.0; unchanged |

## 4. Kept

The **optional project-budget field** of the future contact form (spec §7) is preserved as a Phase 09 requirement. No budget field exists today; the current form is unchanged.
