// Typed content contracts (Phase 02.2).
//
// Content lives here, separate from presentation. Every value must come from verified original
// material (commit 518bc68 or the documented Phase 02.0 cleanup) — nothing is invented. Fields
// whose truth is unknown are omitted rather than guessed. Provenance and review status travel
// with the content so later phases can tell retained copy from approved V3 copy.

/** How far a piece of content has been reviewed. None of it is approved V3 publishable copy yet. */
export type ReviewStatus =
  /** Original committed copy kept verbatim. */
  | "original-retained"
  /** Original copy with unsupported outcome claims removed in Phase 02.0 (no replacement written). */
  | "original-claims-removed";

export interface Provenance {
  /** Where the content was taken from, e.g. "518bc68 client/src/components/…". */
  source: string;
  /** Free-form notes: edits made, open questions. */
  notes?: string;
}

export interface Review {
  status: ReviewStatus;
  /** Always false until the owner approves the copy for the public V3 experience. */
  approvedForPublicV3: false;
  /** Open owner questions attached to this item (spelling disputes, claim evidence…). */
  flags: readonly string[];
}

export interface ImageSource {
  src: string;
  width: number;
  height: number;
}

export interface ProjectArtwork {
  /** Optimized 760 × 760 WebP derivative (Phase 02.0), used for lists and the archive. */
  thumbnail: ImageSource;
  /** Original committed artwork in client/public, used only where a larger rendition is needed. */
  original: ImageSource;
  alt: string;
}

export interface Project {
  /** Stable technical identifier. Not a display name. */
  id: string;
  /** Stable URL segment: /work/:slug. Chosen in Phase 02.2; does not resolve naming disputes. */
  slug: string;
  /** Display name exactly as in the original committed copy. */
  name: string;
  /** Client name where the original copy states it. Omitted when unknown. */
  client?: string;
  /** Campaign name where the original copy states it. Omitted when unknown. */
  campaign?: string;
  /** Other spellings found in the original copy. Recorded, not resolved. */
  nameVariants: readonly string[];
  /** Retained original description (outcome claims removed where noted). */
  description: string;
  artwork: ProjectArtwork;
  provenance: Provenance;
  review: Review;
}

export interface Service {
  id: string;
  /** Original service title. */
  title: string;
  /** Original service description. */
  description: string;
  provenance: Provenance;
  review: Review;
}

export interface SocialLink {
  id: "facebook" | "instagram";
  label: string;
  href: string;
}

export interface AgencyContent {
  name: string;
  about: { heading: string; paragraphs: readonly string[] };
  philosophy: { heading: string; vision: string; mission: string };
  social: readonly SocialLink[];
  provenance: Provenance;
  review: Review;
}
