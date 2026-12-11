import type { Service } from "./contracts";

// The six original services, in their original order.
// Titles and descriptions: original committed copy (518bc68 Services.jsx), unchanged except one
// removed leading space (Phase 02.0). Known mismatches are flagged, not corrected: the Creative,
// Media and Marketing descriptions describe e-commerce, mobile apps and analytics
// (docs/phases/phase-01/CONTENT-INVENTORY.md §2). Not approved for the public V3 experience.

const SOURCE = "518bc68 client/src/components/Servecies/Services.jsx";

const service = (id: string, title: string, description: string, flags: string[] = []): Service => ({
  id,
  title,
  description,
  provenance: { source: SOURCE },
  review: { status: "original-retained", approvedForPublicV3: false, flags },
});

export const services: readonly Service[] = [
  service("web-development", "Web Development",
    "We develop high-quality, responsive websites for businesses of all sizes."),
  service("branding", "Branding",
    "Similar to lightning in the sky that catches everyone's attention, our branding service will make your brand stand out in the market.",
    ["Outcome wording “will make your brand stand out in the market” needs owner review"]),
  service("social-media", "Social Media",
    "We're here to assist you in connecting with your target audience and utilizing our proven content strategy, planning, media buying services",
    ["“proven content strategy” needs owner evidence"]),
  service("creative", "Creative",
    "We create seamless, user-friendly e-commerce platforms that cater to your business's needs and goals.",
    ["Description describes e-commerce, not Creative (definition mismatch)"]),
  service("media", "Media",
    "Our mobile app development services will help you create engaging, intuitive, and user-friendly mobile apps for your business.",
    ["Description describes mobile apps, not Media (definition mismatch)"]),
  service("marketing", "Marketing",
    "Our analytics and reporting services will help you understand your business's performance and make data-driven decisions.",
    ["Description describes analytics and reporting (definition mismatch)"]),
];
