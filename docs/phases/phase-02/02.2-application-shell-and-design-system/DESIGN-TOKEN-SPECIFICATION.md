# Phase 02.2 — Design Token Specification

Source of truth: `client/src/styles/tokens.css`. Verified by `client/tests/unit/design-tokens.test.ts`, which parses the real stylesheet, resolves `var()` chains per theme and computes WCAG 2.2 contrast ratios.

Three tiers:
1. **Primitives** (`--zt-*`): the exact approved palette. Components never use them directly.
2. **Derived shades** (`--zt-derived-*`): neutral and functional shades derived from the primitives only where a primitive cannot meet contrast (surfaces, borders, muted text, a darker error and success for light backgrounds). They are not a new brand palette.
3. **Semantic tokens** (`--color-*`): what components use, resolved per theme scope.

## 1. Approved primitive palette (exact; unit-tested)

| Name | Token | Value |
|---|---|---|
| Origin Black | `--zt-origin-black` | `#08090D` |
| Editorial White | `--zt-editorial-white` | `#F5F4F0` |
| Signature Cobalt | `--zt-signature-cobalt` | `#3155FF` |
| Dimension Violet | `--zt-dimension-violet` | `#A89AF5` |
| Creative Orange | `--zt-creative-orange` | `#FF7548` |
| Energy Lime | `--zt-energy-lime` | `#C9FF38` |

The original logo files are unchanged.

## 2. Derived shades

| Group | Tokens (value) | Purpose |
|---|---|---|
| Ink (dark scopes) | surface `#12141B`, raised `#1C1F2A`, secondary `#C9C8C2`, muted `#9C9CA6`, border `#3A3D4A`, border-strong `#6E7180`, disabled `#7C7D86` | surfaces and readable secondary text on Origin Black |
| Paper (light scopes) | surface `#ECEAE3`, raised `#E2DFD5`, secondary `#33343B`, muted `#5C5D64`, border `#C9C6BC`, border-strong `#75767D`, disabled `#6E6F76`, error `#B23A10` (darkened Creative Orange), success `#3D6600` (darkened Energy Lime) | the same roles on Editorial White |
| Cobalt | hover `#2443D6`, surface `#2B4BE6`, raised `#2441CC`, secondary `#F0F1FF`, muted `#E9EBFF`, border `#7D93FF`, border-strong `#C3CCFF` | the same roles on Signature Cobalt |

## 3. Semantic tokens

`--color-bg`, `--color-surface`, `--color-surface-raised`, `--color-fg`, `--color-fg-secondary`, `--color-fg-muted`, `--color-border`, `--color-border-strong`, `--color-accent` (decorative), `--color-accent-text` (accent safe for text), `--color-interactive-bg` / `-fg`, `--color-interactive-hover-bg` / `-fg`, `--color-focus`, `--color-disabled-fg` / `-bg`, `--color-error`, `--color-success`, `--color-overlay`, `--color-dialog-bg`, `--color-selection-bg` / `-fg`, `--color-link`, `--color-link-hover`, plus `color-scheme`.

The unit test requires all 21 core semantic tokens to resolve to a colour in every theme.

## 4. Theme scopes and overrides

| Scope | Background | Text | Accent (decorative / text) | Focus | Used in the shell |
|---|---|---|---|---|---|
| `[data-theme="origin"]` (default, `:root`) | Origin Black | Editorial White | Cobalt / Violet | Energy Lime | app, hero, contact, 404, footer, menu |
| `[data-theme="editorial"]` | Editorial White | Origin Black | Cobalt / Cobalt | Cobalt | work, services, archive, project pages |
| `[data-theme="cobalt"]` | Signature Cobalt | Editorial White | Lime / Lime | Energy Lime | about + philosophy |
| `[data-accent="cobalt|violet|orange|lime"]` | — | — | overrides `--color-accent` only | — | specimen demonstration |

Scopes nest: any element can set `data-theme`, and its subtree resolves every semantic token again. This is the mechanism future scenes will use. There is no JavaScript theme engine. The proposed campaign colour directions remain unverified creative concepts and are not encoded as client brand themes.

Error and state are never shown by colour alone. `StatusMessage` renders text, a `data-status` attribute and a left marker bar. In the cobalt theme the error text uses Editorial White (contrast 4.93:1) and relies on wording and the marker.

## 5. Actual contrast results (WCAG 2.2, computed from `tokens.css`)

Requirements: 4.5:1 for text (SC 1.4.3), 3:1 for non-text UI components and focus indicators (SC 1.4.11). Disabled controls are exempt (SC 1.4.3 exception) and are shown for information. 48 of 48 required pairs pass; 0 fail.

### origin

| Pair | Foreground | Background | Ratio | Required | Result |
|---|---|---|---|---|---|
| body text (`--color-fg` on `--color-bg`) | #F5F4F0 | #08090D | 18.08:1 | 4.5:1 | PASS |
| text on surface (`--color-fg` on `--color-surface`) | #F5F4F0 | #12141B | 16.71:1 | 4.5:1 | PASS |
| secondary text (`--color-fg-secondary` on `--color-bg`) | #C9C8C2 | #08090D | 11.87:1 | 4.5:1 | PASS |
| muted text (`--color-fg-muted` on `--color-bg`) | #9C9CA6 | #08090D | 7.32:1 | 4.5:1 | PASS |
| muted on surface (`--color-fg-muted` on `--color-surface`) | #9C9CA6 | #12141B | 6.76:1 | 4.5:1 | PASS |
| accent text (`--color-accent-text` on `--color-bg`) | #A89AF5 | #08090D | 8.16:1 | 4.5:1 | PASS |
| link (`--color-link` on `--color-bg`) | #F5F4F0 | #08090D | 18.08:1 | 4.5:1 | PASS |
| link hover (`--color-link-hover` on `--color-bg`) | #A89AF5 | #08090D | 8.16:1 | 4.5:1 | PASS |
| error text (`--color-error` on `--color-bg`) | #FF7548 | #08090D | 7.48:1 | 4.5:1 | PASS |
| success text (`--color-success` on `--color-bg`) | #C9FF38 | #08090D | 16.91:1 | 4.5:1 | PASS |
| primary control label (`--color-interactive-fg` on `--color-interactive-bg`) | #08090D | #F5F4F0 | 18.08:1 | 4.5:1 | PASS |
| primary control hover (`--color-interactive-hover-fg` on `--color-interactive-hover-bg`) | #08090D | #C9FF38 | 16.91:1 | 4.5:1 | PASS |
| selection (`--color-selection-fg` on `--color-selection-bg`) | #08090D | #A89AF5 | 8.16:1 | 4.5:1 | PASS |
| focus indicator (non-text) (`--color-focus` on `--color-bg`) | #C9FF38 | #08090D | 16.91:1 | 3:1 | PASS |
| control border (non-text) (`--color-border-strong` on `--color-bg`) | #6E7180 | #08090D | 4.11:1 | 3:1 | PASS |
| primary control shape (non-text) (`--color-interactive-bg` on `--color-bg`) | #F5F4F0 | #08090D | 18.08:1 | 3:1 | PASS |
| disabled (exempt) (`--color-disabled-fg` on `--color-bg`) | #7C7D86 | #08090D | 4.87:1 | exempt | n/a |

### editorial

| Pair | Foreground | Background | Ratio | Required | Result |
|---|---|---|---|---|---|
| body text (`--color-fg` on `--color-bg`) | #08090D | #F5F4F0 | 18.08:1 | 4.5:1 | PASS |
| text on surface (`--color-fg` on `--color-surface`) | #08090D | #ECEAE3 | 16.53:1 | 4.5:1 | PASS |
| secondary text (`--color-fg-secondary` on `--color-bg`) | #33343B | #F5F4F0 | 11.26:1 | 4.5:1 | PASS |
| muted text (`--color-fg-muted` on `--color-bg`) | #5C5D64 | #F5F4F0 | 5.95:1 | 4.5:1 | PASS |
| muted on surface (`--color-fg-muted` on `--color-surface`) | #5C5D64 | #ECEAE3 | 5.44:1 | 4.5:1 | PASS |
| accent text (`--color-accent-text` on `--color-bg`) | #3155FF | #F5F4F0 | 4.93:1 | 4.5:1 | PASS |
| link (`--color-link` on `--color-bg`) | #08090D | #F5F4F0 | 18.08:1 | 4.5:1 | PASS |
| link hover (`--color-link-hover` on `--color-bg`) | #2443D6 | #F5F4F0 | 6.70:1 | 4.5:1 | PASS |
| error text (`--color-error` on `--color-bg`) | #B23A10 | #F5F4F0 | 5.44:1 | 4.5:1 | PASS |
| success text (`--color-success` on `--color-bg`) | #3D6600 | #F5F4F0 | 6.16:1 | 4.5:1 | PASS |
| primary control label (`--color-interactive-fg` on `--color-interactive-bg`) | #F5F4F0 | #08090D | 18.08:1 | 4.5:1 | PASS |
| primary control hover (`--color-interactive-hover-fg` on `--color-interactive-hover-bg`) | #F5F4F0 | #3155FF | 4.93:1 | 4.5:1 | PASS |
| selection (`--color-selection-fg` on `--color-selection-bg`) | #08090D | #C9FF38 | 16.91:1 | 4.5:1 | PASS |
| focus indicator (non-text) (`--color-focus` on `--color-bg`) | #3155FF | #F5F4F0 | 4.93:1 | 3:1 | PASS |
| control border (non-text) (`--color-border-strong` on `--color-bg`) | #75767D | #F5F4F0 | 4.11:1 | 3:1 | PASS |
| primary control shape (non-text) (`--color-interactive-bg` on `--color-bg`) | #08090D | #F5F4F0 | 18.08:1 | 3:1 | PASS |
| disabled (exempt) (`--color-disabled-fg` on `--color-bg`) | #6E6F76 | #F5F4F0 | 4.54:1 | exempt | n/a |

### cobalt

| Pair | Foreground | Background | Ratio | Required | Result |
|---|---|---|---|---|---|
| body text (`--color-fg` on `--color-bg`) | #F5F4F0 | #3155FF | 4.93:1 | 4.5:1 | PASS |
| text on surface (`--color-fg` on `--color-surface`) | #F5F4F0 | #2B4BE6 | 5.87:1 | 4.5:1 | PASS |
| secondary text (`--color-fg-secondary` on `--color-bg`) | #F0F1FF | #3155FF | 4.84:1 | 4.5:1 | PASS |
| muted text (`--color-fg-muted` on `--color-bg`) | #E9EBFF | #3155FF | 4.59:1 | 4.5:1 | PASS |
| muted on surface (`--color-fg-muted` on `--color-surface`) | #E9EBFF | #2B4BE6 | 5.47:1 | 4.5:1 | PASS |
| accent text (`--color-accent-text` on `--color-bg`) | #C9FF38 | #3155FF | 4.61:1 | 4.5:1 | PASS |
| link (`--color-link` on `--color-bg`) | #F5F4F0 | #3155FF | 4.93:1 | 4.5:1 | PASS |
| link hover (`--color-link-hover` on `--color-bg`) | #C9FF38 | #3155FF | 4.61:1 | 4.5:1 | PASS |
| error text (`--color-error` on `--color-bg`) | #F5F4F0 | #3155FF | 4.93:1 | 4.5:1 | PASS |
| success text (`--color-success` on `--color-bg`) | #C9FF38 | #3155FF | 4.61:1 | 4.5:1 | PASS |
| primary control label (`--color-interactive-fg` on `--color-interactive-bg`) | #F5F4F0 | #08090D | 18.08:1 | 4.5:1 | PASS |
| primary control hover (`--color-interactive-hover-fg` on `--color-interactive-hover-bg`) | #08090D | #C9FF38 | 16.91:1 | 4.5:1 | PASS |
| selection (`--color-selection-fg` on `--color-selection-bg`) | #08090D | #C9FF38 | 16.91:1 | 4.5:1 | PASS |
| focus indicator (non-text) (`--color-focus` on `--color-bg`) | #C9FF38 | #3155FF | 4.61:1 | 3:1 | PASS |
| control border (non-text) (`--color-border-strong` on `--color-bg`) | #C3CCFF | #3155FF | 3.46:1 | 3:1 | PASS |
| primary control shape (non-text) (`--color-interactive-bg` on `--color-bg`) | #08090D | #3155FF | 3.67:1 | 3:1 | PASS |
| disabled (exempt) (`--color-disabled-fg` on `--color-bg`) | #C3CCFF | #3155FF | 3.46:1 | exempt | n/a |

Limitations: these are token-pair checks only, not a claim of full WCAG conformance. Text over photographs and gradients (the hero glow) and large-text exemptions were not used to justify any pair.

## 6. Typography tokens

See [TYPOGRAPHY-AND-RESPONSIVE-FOUNDATION.md](TYPOGRAPHY-AND-RESPONSIVE-FOUNDATION.md): `--font-sans`, `--font-display`, `--font-mono`, eleven `--type-*` role sizes, leading, tracking and weights.

## 7. Spacing, layout, borders and controls

| Token | Value |
|---|---|
| `--space-1 … --space-10` | 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8 rem (4 px base) |
| `--gutter` | `clamp(1.25rem, 5.9vw, 6.75rem)` (20 → 108 px) |
| `--section-space` | `clamp(4.5rem, 8.5vw, 9rem)` |
| `--container-max` | 111.25rem (1780 px) |
| `--reading-width` / `-wide` | 44ch / 65ch |
| `--header-height` | 4.625rem (74 px); 4rem < 1024 px; 3.75rem < 768 px |
| `--border-width` | 1px |
| `--radius-sm` / `-md` / `-pill` | 4px / 10px / 999px |
| `--control-height` / `-compact` | 3rem (48 px) / 2.75rem (44 px) |
| `--touch-target` | 2.75rem (44 px minimum) |
| `--focus-width` / `--focus-offset` | 2px / 4px |
| `--safe-top/right/bottom/left` | `env(safe-area-inset-*, 0px)` |
| `--viewport-height` | `100vh`, `100dvh` where supported |

## 8. Stacking tokens

`--z-base 0`, `--z-scene 0`, `--z-content 1`, `--z-scene-overlay 10`, `--z-navigation 20`, `--z-menu 30`, `--z-announcement 40`, `--z-skip-link 50`, `--z-diagnostics 60`. See LAYER-AND-STACKING-CONTRACT.md.

## 9. Motion tokens

`--duration-instant 80ms`, `--duration-fast 150ms`, `--duration-base 240ms`, `--duration-slow 400ms`, `--ease-standard cubic-bezier(0.2,0,0,1)`, `--ease-exit cubic-bezier(0.4,0,1,1)`. Under `prefers-reduced-motion: reduce` every duration becomes `0.01ms` (e2e verified). They are motion-duration references only; no animation system was built.

## 10. Control states

`PillButton` and `PillLink` have primary and secondary variants with hover, active (1 px press), `:focus-visible` (2 px outline in `--color-focus`, 4 px offset), disabled and `data-busy` (wait cursor). `IconButton` has a 44 px minimum and requires a label. `.text-link` is the editorial link with an underline and a glyph. Fields: 48 px height, visible label, an underline border, and a focus outline. All are shown in the dev-only specimen and in evidence image 10.
