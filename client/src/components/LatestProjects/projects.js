import estate from "../../assets/campaigns/estate.webp";
import aghnam from "../../assets/campaigns/aghnam.webp";
import efreshha from "../../assets/campaigns/efreshha.webp";
import monstel from "../../assets/campaigns/monstel.webp";

// Names and descriptions are the original committed copy (518bc68, LatestProjects.jsx).
// Phase 02.0 removed only the unsupported outcome clauses; see
// docs/phases/phase-02/02.0-preservation-and-baseline/SELECTIVE-CLEANUP-INVENTORY.md.
// Not approved V3 case-study copy.
export const projects = [
  { id: "idea-estate", name: "IDEA ESTATE", image: estate,
    alt: "IDEA ESTATE Royal Tower campaign artwork",
    description: "High-impact visual campaign for IDEA ESTATE’s Royal Tower, emphasizing luxury living, flexible payments, and investment value." },
  { id: "aghnam-aldera", name: "Aghnam Aldera", image: aghnam,
    alt: "Aghnam Aldera campaign artwork",
    description: "Tasty visuals and bold branding for Aghnam Al-Deira, highlighting premium meats and irresistible flavor." },
  { id: "efreshha", name: "efreshha w farfeshha", image: efreshha,
    alt: "efreshha w farfeshha campaign artwork",
    description: "A relaxed, fun campaign for Efreshhaa w Farfeshhaa, highlighting stress-free online shopping with bold visuals, smart copy, and instant access via QR and mobile UI." },
  { id: "monstel", name: "monstel", image: monstel,
    alt: "Monstel campaign artwork",
    description: "A creative hair growth campaign for Monstel Oil, with a visual concept that blends nature, care, and powerful transformation." },
];
