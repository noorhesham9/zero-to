import estate from "../assets/campaigns/estate.webp";
import aghnam from "../assets/campaigns/aghnam.webp";
import efreshha from "../assets/campaigns/efreshha.webp";
import monstel from "../assets/campaigns/monstel.webp";
import type { Project } from "./contracts";

// The four original campaigns, in their original order.
// Names and descriptions: original committed copy (518bc68 LatestProjects.jsx), with the
// unsupported outcome clauses removed in Phase 02.0 (SELECTIVE-CLEANUP-INVENTORY.md §4).
// Naming discrepancies are recorded in nameVariants and left unresolved (owner decision).
// Thumbnails: 760² WebP derivatives (Phase 02.0). Originals: committed JPEGs in client/public.

const THUMB = { width: 760, height: 760 } as const;
const SOURCE = "518bc68 client/src/components/LatestProjects/LatestProjects.jsx";

export const projects: readonly Project[] = [
  {
    id: "idea-estate",
    slug: "royal-tower",
    name: "IDEA ESTATE",
    client: "IDEA ESTATE",
    campaign: "Royal Tower",
    nameVariants: ["IDEA ESTATE", "Idea Estate"],
    description:
      "High-impact visual campaign for IDEA ESTATE’s Royal Tower, emphasizing luxury living, flexible payments, and investment value.",
    artwork: {
      thumbnail: { src: estate, ...THUMB },
      original: { src: "/project1.jpeg", width: 1600, height: 1600 },
      alt: "IDEA ESTATE Royal Tower campaign artwork",
    },
    provenance: { source: SOURCE, notes: "Removed: “— driving strong engagement and qualified leads”." },
    review: {
      status: "original-claims-removed",
      approvedForPublicV3: false,
      flags: ["“High-impact” needs owner review", "Canonical display name (IDEA ESTATE vs Royal Tower) unconfirmed"],
    },
  },
  {
    id: "aghnam-aldera",
    slug: "aghnam-aldera",
    name: "Aghnam Aldera",
    nameVariants: ["Aghnam Aldera", "Aghnam Al-Deira"],
    description:
      "Tasty visuals and bold branding for Aghnam Al-Deira, highlighting premium meats and irresistible flavor.",
    artwork: {
      thumbnail: { src: aghnam, ...THUMB },
      original: { src: "/project2aghnam.jpeg", width: 1600, height: 1600 },
      alt: "Aghnam Aldera campaign artwork",
    },
    provenance: { source: SOURCE, notes: "Removed: “— boosting customer appetite, engagement, and daily orders”." },
    review: {
      status: "original-claims-removed",
      approvedForPublicV3: false,
      flags: ["Spelling: “Aghnam Aldera” vs “Aghnam Al-Deira” unresolved"],
    },
  },
  {
    id: "efreshha",
    slug: "efreshha-w-farfeshha",
    name: "efreshha w farfeshha",
    nameVariants: ["efreshha w farfeshha", "Efreshhaa w Farfeshhaa"],
    description:
      "A relaxed, fun campaign for Efreshhaa w Farfeshhaa, highlighting stress-free online shopping with bold visuals, smart copy, and instant access via QR and mobile UI.",
    artwork: {
      thumbnail: { src: efreshha, ...THUMB },
      original: { src: "/project3.jpeg", width: 2560, height: 2560 },
      alt: "efreshha w farfeshha campaign artwork",
    },
    provenance: { source: SOURCE },
    review: {
      status: "original-retained",
      approvedForPublicV3: false,
      flags: ["Spelling: “efreshha w farfeshha” vs “Efreshhaa w Farfeshhaa” unresolved"],
    },
  },
  {
    id: "monstel",
    slug: "monstel",
    name: "monstel",
    client: "Monstel Oil",
    nameVariants: ["monstel", "Monstel Oil"],
    description:
      "A creative hair growth campaign for Monstel Oil, with a visual concept that blends nature, care, and powerful transformation.",
    artwork: {
      thumbnail: { src: monstel, ...THUMB },
      original: { src: "/project4.jpeg", width: 1600, height: 1600 },
      alt: "Monstel campaign artwork",
    },
    provenance: { source: SOURCE, notes: "Removed: “highlighting real regrowth results” (health-adjacent claim)." },
    review: {
      status: "original-claims-removed",
      approvedForPublicV3: false,
      flags: ["Capitalisation: “monstel” vs “Monstel Oil” unresolved"],
    },
  },
];

export function findProjectBySlug(slug: string | undefined): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

/** The project after the given one, wrapping to the first. */
export function nextProject(project: Project): Project {
  const index = projects.indexOf(project);
  return projects[(index + 1) % projects.length];
}

/** 1-based position label, e.g. "01 / 04". */
export function projectPosition(project: Project): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(projects.indexOf(project) + 1)} / ${pad(projects.length)}`;
}
