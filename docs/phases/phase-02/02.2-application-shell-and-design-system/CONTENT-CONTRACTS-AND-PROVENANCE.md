# Phase 02.2 — Content Contracts and Provenance

Rule followed: nothing was invented. Every string is the original committed copy from `518bc68`, with only the Phase 02.0 removals of unsupported outcome claims. Unknown fields are omitted, not guessed. Every item carries `review.approvedForPublicV3: false`.

## 1. Typed models (`client/src/content/contracts.ts`)

- **Project**: `id` (technical), `slug` (URL), `name` (original display name), optional `client` and `campaign` (only where the original copy states them), `nameVariants` (spellings found, unresolved), `description`, `artwork { thumbnail, original, alt }`, `provenance { source, notes? }`, `review { status, approvedForPublicV3: false, flags[] }`.
- **Service**: `id`, `title`, `description`, `provenance`, `review`.
- **AgencyContent**: `name`, `about { heading, paragraphs[] }`, `philosophy { heading, vision, mission }`, `social[]` (Facebook and Instagram only), `provenance`, `review`.
- **ReviewStatus**: `original-retained` or `original-claims-removed`. There is deliberately no "approved" status yet.

## 2. Projects (`content/projects.ts`)

| # | Name | Slug | Client / campaign (as stated) | Thumbnail (WebP 760²) | Original artwork | Phase 02.0 removal | Open flags |
|---|---|---|---|---|---|---|---|
| 01 | IDEA ESTATE | royal-tower | IDEA ESTATE / Royal Tower | `assets/campaigns/estate.webp` | `public/project1.jpeg` 1600² | "— driving strong engagement and qualified leads" | "High-impact" wording; canonical name IDEA ESTATE vs Royal Tower |
| 02 | Aghnam Aldera | aghnam-aldera | — | `aghnam.webp` | `project2aghnam.jpeg` 1600² | "— boosting customer appetite, engagement, and daily orders" | spelling Aldera vs Al-Deira |
| 03 | efreshha w farfeshha | efreshha-w-farfeshha | — | `efreshha.webp` | `project3.jpeg` 2560² | none (original copy retained verbatim) | spelling vs "Efreshhaa w Farfeshhaa" |
| 04 | monstel | monstel | Monstel Oil (from the description) | `monstel.webp` | `project4.jpeg` 1600² | "highlighting real regrowth results" (health-adjacent) | capitalisation monstel vs Monstel Oil |

Source: `518bc68 client/src/components/LatestProjects/LatestProjects.jsx`. The alt texts end with "campaign artwork" and describe the artwork, not outcomes. The thumbnails are the Phase 02.0 WebP derivatives. Project pages offer the original JPEG through `srcset` for larger renditions only.

## 3. Services (`content/services.ts`)

Six, in original order: Web Development, Branding, Social Media, Creative, Media, Marketing. Source: `518bc68 client/src/components/Servecies/Services.jsx`. Flags (recorded, not corrected):
- Branding: the outcome wording "will make your brand stand out in the market" needs owner review.
- Social Media: "proven content strategy" needs owner evidence.
- Creative: the description is about e-commerce (definition mismatch).
- Media: the description is about mobile apps (definition mismatch).
- Marketing: the description is about analytics and reporting (definition mismatch).

## 4. Agency content (`content/agency.ts`)

- About: heading "Discover The Journey Behind Our Brand" plus the three original paragraphs.
- Philosophy: heading **"Our Customers Are Our Partners"** (original wording kept; the rejected rewording "Our clients are our partners" is asserted absent by unit and e2e tests), with the original vision and mission text.
- Social: `https://web.facebook.com/ZER0.T0`, `https://www.instagram.com/zeroto.marketing.agency` (verified in Phase 01, unchanged).
- Source: `518bc68` AboutUs.jsx, OurPhilosophy.jsx, Footer.jsx.

## 5. Available artwork

The four campaign JPEGs in `client/public` (`project1.jpeg`, `project2aghnam.jpeg`, `project3.jpeg`, `project4.jpeg`), their four WebP thumbnails, the original logo SVGs (`Zero-To-logoWhite.svg` used in header and hero), and the showreel `home_video.mp4` (loaded only on demand). No new imagery was added; no stock or AI imagery is presented as agency or client work.

## 6. Unknown content (not fabricated, left empty)

Client names for Aghnam Aldera and efreshha w farfeshha beyond the names in the copy; campaign dates, years, roles, deliverables and team credits; results and metrics of any kind; team members; services' final V3 definitions; contact address or phone; testimonials; additional case-study imagery.

## 7. Unsupported claims (kept out)

The Phase 01/02.0 list stays excluded and is asserted absent by unit tests: qualified leads, strong engagement, daily orders, customer appetite, regrowth results. Also asserted absent: Pricing, prices or packages, percentages or "N+" metrics, e-mail addresses, Egyptian phone numbers, and the rejected slogan "From zero to impact".

## 8. Owner input still required

1. Canonical display names and spellings for all four campaigns (the slugs are fixed now; display names can change without breaking URLs).
2. Evidence for, or approval to drop, the flagged service wording; correct definitions for Creative, Media and Marketing.
3. Approval of any copy for the public V3 experience (`approvedForPublicV3` stays `false` until then).
4. Any additional project facts (client, year, scope, deliverables) and their sources.
5. Permission and licence confirmation for showing client campaign artwork in the V3 case-study format.
