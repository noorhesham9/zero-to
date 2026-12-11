# ZERO-TO V3 — Phase 01 Content Inventory

Audit date: 2026-12-11. Evidence labels are defined in [PHASE-01-AUDIT-REPORT.md](PHASE-01-AUDIT-REPORT.md).

Content classification used in this report:

- **VERIFIED ORIGINAL CONTENT**: text present in the committed baseline `518bc68`.
- **VERIFIED AVAILABLE ASSET**: a file that exists in the repository.
- **PROPOSED V3 VISUALIZATION**: an idea for future work, not existing content.
- **MISSING CONTENT**: required by the V3 spec, not present.
- **UNKNOWN / NEEDS OWNER INPUT**: cannot be resolved from the repository.

Text rewritten by the uncommitted redesign is **not** original content. It was written by a previous agent and has not been approved by the owner. It is quoted only where it matters for a conflict.

## 1. Campaigns

Source: `client/src/components/LatestProjects/LatestProjects.jsx` lines 19-45 at HEAD (original). The redesign moved the data to `client/src/components/LatestProjects/projects.js` lines 6-19 with rewritten descriptions and new sector labels.

### Findings that apply to all four campaigns

- Each campaign has **one final artwork** and nothing else: no layered source files, no video, no colour or typography specification, no deliverable list, no strategy notes, no metrics (VERIFIED by inventory).
- The HEAD descriptions are the only original campaign text. Three of them contain **outcome claims with no supporting evidence in the repository**. They must not be reused in V3 unless the owner provides proof.
- The redesign's sector labels ("Real estate", "Food & beverage", "E-commerce", "Beauty & care") are inferences by the previous agent, not original classifications.
- **Decode constraint:** until the owner supplies more material, every Hold to Decode experience must rely only on verified visual elements of the final artwork (regions, crops, depth separation of the existing image). No invented layers, deliverables or data.
- The `old-zeroto` branch contains an owner-supplied replacement image for Efreshhaa (`client/public/project3.webp`, commit `e0417c0`). It is legacy-branch material; the owner should say whether it is the preferred artwork.

### 1.1 Royal Tower — Idea Estate

| Item | Finding | Classification |
|---|---|---|
| Name as displayed | "IDEA ESTATE" (`LatestProjects.jsx:21`) | VERIFIED ORIGINAL CONTENT |
| Client and campaign | Client Idea Estate; project "Royal Tower" (named in the description) | VERIFIED ORIGINAL CONTENT |
| Original description | "High-impact visual campaign for IDEA ESTATE's Royal Tower, emphasizing luxury living, flexible payments, and investment value — driving strong engagement and qualified leads." (`:23`) | VERIFIED ORIGINAL CONTENT |
| Unverified claim | "driving strong engagement and qualified leads" | UNKNOWN / NEEDS OWNER INPUT (proof) |
| Industry | Real estate (implied by the description) | INFERRED |
| Artwork | `client/public/project1.jpeg` 1600×1600; derivatives `client/src/assets/campaigns/estate.webp` 760², `campaign-preview.webp` 340²; possibly `client/public/project1.webp` 1080² (link not verified) | VERIFIED AVAILABLE ASSET |
| Redesign alt text | "Royal Tower wrapped in gold fabric in the Idea Estate campaign" (`projects.js:8`), describing the artwork | Redesign text |
| Video, colours, typography, deliverables, case study, metrics | None | MISSING CONTENT |
| Possible Decode layers | Regions of the final artwork only (tower, fabric, copy blocks) | PROPOSED V3 VISUALIZATION |
| Sufficient for a cinematic world | No | — |

### 1.2 Aghnam Aldera

| Item | Finding | Classification |
|---|---|---|
| Name as displayed | "Aghnam Aldera" (`:27`) | VERIFIED ORIGINAL CONTENT |
| Spelling conflict | The description spells it "Aghnam Al-Deira" | UNKNOWN / NEEDS OWNER INPUT (canonical spelling) |
| Original description | "Tasty visuals and bold branding for Aghnam Al-Deira, highlighting premium meats and irresistible flavor — boosting customer appetite, engagement, and daily orders." (`:29`) | VERIFIED ORIGINAL CONTENT |
| Unverified claim | "boosting customer appetite, engagement, and daily orders" | UNKNOWN / NEEDS OWNER INPUT (proof) |
| Industry | Food: premium meats | INFERRED from description |
| Artwork | `client/public/project2aghnam.jpeg` 1600×1600; `campaigns/aghnam.webp` 760² | VERIFIED AVAILABLE ASSET |
| Video, colours, typography, deliverables, case study, metrics | None | MISSING CONTENT |
| Possible Decode layers | Regions of the final artwork only | PROPOSED V3 VISUALIZATION |
| Sufficient for a cinematic world | No | — |

### 1.3 Efreshha w Farfeshha

| Item | Finding | Classification |
|---|---|---|
| Name as displayed | "efreshha w farfeshha" (lower case, `:33`) | VERIFIED ORIGINAL CONTENT |
| Spelling conflict | The description spells it "Efreshhaa w Farfeshhaa" | UNKNOWN / NEEDS OWNER INPUT |
| Original description | "A relaxed, fun campaign for Efreshhaa w Farfeshhaa, highlighting stress-free online shopping with bold visuals, smart copy, and instant access via QR and mobile UI." (`:35`) | VERIFIED ORIGINAL CONTENT |
| Unverified claim | None stated as a result. The QR and mobile UI are features of the artwork. | — |
| Industry | Online shopping / e-commerce | INFERRED |
| Artwork | `client/public/project3.jpeg` 2560×2560 (highest resolution of the four); `campaigns/efreshha.webp` 760² | VERIFIED AVAILABLE ASSET |
| Video, colours, typography, UI source, QR target, case study, metrics | None | MISSING CONTENT |
| Possible Decode layers | Phone screen, QR code, copy blocks as regions of the artwork | PROPOSED V3 VISUALIZATION |
| Sufficient for a cinematic world | No | — |

### 1.4 Monstel

| Item | Finding | Classification |
|---|---|---|
| Name as displayed | "monstel" (lower case, `:39`); description says "Monstel Oil" | VERIFIED ORIGINAL CONTENT |
| Original description | "A creative hair growth campaign for Monstel Oil, highlighting real regrowth results with a visual concept that blends nature, care, and powerful transformation." (`:41`) | VERIFIED ORIGINAL CONTENT |
| Unverified claim | "real regrowth results". This is a health-adjacent product claim and carries extra risk. | UNKNOWN / NEEDS OWNER INPUT (proof) |
| Industry | Hair care | INFERRED |
| Artwork | `client/public/project4.jpeg` 1600×1600; `campaigns/monstel.webp` 760² | VERIFIED AVAILABLE ASSET |
| Video, colours, typography, deliverables, case study, metrics | None | MISSING CONTENT |
| Possible Decode layers | Regions of the final artwork only | PROPOSED V3 VISUALIZATION |
| Sufficient for a cinematic world | No | — |

### 1.5 Other project content

- HEAD shows a "Rest Of Projects" button (`LatestProjects.jsx:305`) with no destination (documented as dead in the redesign README). No other projects exist in the repository.
- The redesign heading says "Four campaigns from the studio."

## 2. Services

Source: `client/src/components/Servecies/Services.jsx` lines 8-51 at HEAD (original). The folder name contains the typo "Servecies".

### 2.1 Original service content (VERIFIED ORIGINAL CONTENT)

| # | Title | Original description | Icon |
|---|---|---|---|
| 1 | Web Development | "We develop high-quality, responsive websites for businesses of all sizes." | `servIocnWeb.svg` |
| 2 | Branding | "Similar to lightning in the sky that catches everyone's attention, our branding service will make your brand stand out in the market." | `servIocnBrand.svg` |
| 3 | Social Media | "We're here to assist you in connecting with your target audience and utilizing our proven content strategy, planning, media buying services" | `servIocnSocial.svg` |
| 4 | Creative | "We create seamless, user-friendly e-commerce platforms that cater to your business's needs and goals." | `servIocnCreative.svg` |
| 5 | Media | "Our mobile app development services will help you create engaging, intuitive, and user-friendly mobile apps for your business." | `servIocnMedia.svg` |
| 6 | Marketing | "Our analytics and reporting services will help you understand your business's performance and make data-driven decisions." | `servIocnMarket.svg` |

### 2.2 Inconsistencies (VERIFIED)

- **Creative** describes e-commerce platform development, not creative work.
- **Media** describes mobile app development, not media production.
- **Marketing** describes analytics and reporting only.
- **Social Media** includes "media buying", which overlaps the Media title.
- Social Media's description has a leading space and no closing full stop.
- The redesign rewrote all six descriptions (`Services.jsx:1-8` in the working tree). The rewrite keeps the same mismatches (Creative mentions e-commerce, Media mentions mobile apps). It is not owner-approved.

### 2.3 Service assessment against the V3 concepts

| Service | Existing assets | Verified campaign relationship | Approved V3 concept | Assets to create later | Owner input |
|---|---|---|---|---|---|
| Web Development | Icon SVG | None documented | Wireframe Assembly | 3D assembly, materials, motion | Confirm scope and examples |
| Branding | Icon SVG | None documented | Geometry Morphing | Morph geometry | Confirm scope; any real brand work to show |
| Social Media | Icon SVG | None documented | Exploding Content Layers | Content-layer system | Real social content the agency produced |
| Creative | Icon SVG | None documented | Liquid Morph | Organic sculpture | **Correct definition of this service** |
| Media | Icon SVG | None documented | Lens Fly Through | Lens and camera assets | **Correct definition of this service** |
| Marketing | Icon SVG | None documented | Network Expansion | Network geometry | Confirm scope |

Other services facts (VERIFIED):

- No per-service CTA exists at HEAD or in the redesign. The redesign uses expandable `<details>` only.
- No commercial information (deliverables, timelines, process) exists apart from the disabled pricing.
- No duplicate service entries.
- Opportunity: once the owner confirms which campaigns used which services, the four campaigns can illustrate services truthfully. No such mapping exists today.

### 2.4 Pricing (outside the V3 spec)

- `client/src/components/Pricing/Pricing.jsx` at HEAD defines three packages with prices "5000EGP" (line 30), "10000EGP" (line 46) and "30000EGP" (line 62), illustrated by Moon, Mars and Jupiter images. The slide is commented out in `App.jsx:148-150`.
- `client/src/assets/Zero-To Plans.pdf` (13,992,385 bytes) exists. Its content was not opened.
- Pricing is not part of the approved V3 spec. Whether it appears in V3 is an owner decision.

## 3. About and Philosophy

### 3.1 About (VERIFIED ORIGINAL CONTENT, `client/src/components/aboutUs/AboutUs.jsx` at HEAD)

- Animated heading: "Discover The Journey Behind Our Brand" (line 7).
- Body (lines 118-130): "We are a team of dedicated professionals committed to providing top-notch services to our clients. Our mission is to deliver innovative solutions that meet the unique needs of each client. Our team consists of experts in various fields, including technology, design, and marketing. We work collaboratively to ensure that every project is executed with precision and excellence. We believe in the power of creativity and innovation to drive success. Our approach is centered around understanding our clients' goals and challenges, allowing us to develop tailored strategies that deliver results."

### 3.2 Philosophy (VERIFIED ORIGINAL CONTENT, `client/src/components/OurPhilosophy/OurPhilosophy.jsx` at HEAD)

- Animated heading: **"Our Customers Are Our Partners"** (line 6). **VERIFIED present in the original.**
- Vision (lines 120-123): "At Zero To Agency, our vision is to strengthen businesses to achieve their full potential through cutting-edge solutions. We aim to ignite their aspirations and guide them on their journey to new heights of success."
- Mission (lines 125-132): "Our mission is to empower our clients with cutting-edge technology, strategic insights and a relentless commitment to quality. We believe in crafting digital experiences that not only deliver results but also inspire growth and unleash the full potential of our clients. With a keen eye for detail and a passion for excellence, we strive to be the catalyst for change and the driving force behind our clients' digital transformations."

### 3.3 Conflicts in the uncommitted redesign

| Redesign text | Location | Conflict |
|---|---|---|
| "Our clients are our *partners.*" | `OurPhilosophy.jsx:5` (working tree) | Rewords the approved philosophy. V3 must use **"Our Customers Are Our Partners."** |
| "From zero to *impact.*" | `Home.jsx:95` (working tree) | Approved Hero headline is **FROM ZERO. TO EVERYTHING.** |
| "Inside *Zero To.*" and new studio copy | `AboutUs.jsx:8-9` (working tree) | New copy, not owner-approved |

### 3.4 Authentic material for the approved sequences

| Approved sequence | Material available | Status |
|---|---|---|
| Human Story | Original About text only | MISSING CONTENT: no team names, roles or stories |
| Creative Wall | The four campaign artworks | PARTIAL |
| Manifesto | Original vision and mission text, philosophy heading | Available as text |
| Partnership sequence | Philosophy heading | Text only; visuals MISSING |
| Team or studio photography | None. Three stock photos exist and must never be presented as staff. | MISSING CONTENT |
| Creative process imagery | None | MISSING CONTENT |

## 4. Contact and company information

| Item | Finding | Classification |
|---|---|---|
| Facebook | `https://web.facebook.com/ZER0.T0` (`Footer.jsx`, HEAD lines 99; working tree line 7) | VERIFIED ORIGINAL CONTENT |
| Instagram | `https://www.instagram.com/zeroto.marketing.agency` (HEAD line 113; working tree line 8) | VERIFIED ORIGINAL CONTENT |
| WhatsApp, TikTok | Icons with `href="#"` at HEAD (`Footer.jsx:127,140`) | MISSING CONTENT (no real targets) |
| Public email address | None on the site | MISSING CONTENT |
| Phone number | None on the site. The server's email-failure message says "call the number in contact us section" (`Server/utils/email.js:30`), but no number exists. | MISSING CONTENT; inconsistent copy |
| Physical address | None | MISSING CONTENT |
| Legal or privacy pages | None | MISSING CONTENT |
| Contact form fields today | `name` (required), `email` (required), `phoneNumber` (optional, Egyptian mobile pattern), `message` (required) | VERIFIED |
| Approved V3 fields not yet supported | Interested services (multi-select), project budget | MISSING (backend analysis in [V3-IMPLEMENTATION-RISKS.md](V3-IMPLEMENTATION-RISKS.md)) |

## 5. Owner input required

1. Canonical spelling of each campaign name ("Aghnam Aldera" vs "Aghnam Al-Deira"; "Efreshha w Farfeshha" vs "Efreshhaa w Farfeshhaa"; "Monstel" vs "Monstel Oil"; display of "Idea Estate" vs "Royal Tower").
2. Proof for, or removal of, the outcome claims in the Royal Tower, Aghnam Aldera and Monstel descriptions.
3. Campaign source files: layered artwork, colour and type specifications, deliverables, any video.
4. Which campaign image is preferred for Efreshhaa (main's `project3.jpeg` or the legacy branch's owner-supplied image).
5. Correct definitions for the Creative and Media services, and confirmation of all six service scopes.
6. Mapping of campaigns to services, if any.
7. Team and studio photography, names and roles (or approval of a people-free approach).
8. Public contact details: email, phone, WhatsApp, TikTok, address.
9. Legal and privacy page content, if required.
10. Whether pricing appears in V3.
11. Confirmation that "Our Customers Are Our Partners" and the original vision and mission text remain the approved philosophy copy.
