import type { AgencyContent } from "./contracts";

// About, Philosophy (vision and mission) and social links.
// Original committed copy (518bc68 AboutUs.jsx, OurPhilosophy.jsx, Phase 02.0 Footer.jsx).
// The philosophy heading is the original wording; it must not be reworded
// (the previous redesign's “Our clients are our partners.” was rejected in Phase 01).
// No team members, metrics, addresses, phone numbers or e-mail addresses are recorded:
// none have been supplied by the owner.

export const agency: AgencyContent = {
  name: "Zero To",
  about: {
    heading: "Discover The Journey Behind Our Brand",
    paragraphs: [
      "We are a team of dedicated professionals committed to providing top-notch services to our clients. Our mission is to deliver innovative solutions that meet the unique needs of each client.",
      "Our team consists of experts in various fields, including technology, design, and marketing. We work collaboratively to ensure that every project is executed with precision and excellence.",
      "We believe in the power of creativity and innovation to drive success. Our approach is centered around understanding our clients' goals and challenges, allowing us to develop tailored strategies that deliver results.",
    ],
  },
  philosophy: {
    heading: "Our Customers Are Our Partners",
    vision:
      "At Zero To Agency, our vision is to strengthen businesses to achieve their full potential through cutting-edge solutions. We aim to ignite their aspirations and guide them on their journey to new heights of success.",
    mission:
      "Our mission is to empower our clients with cutting-edge technology, strategic insights and a relentless commitment to quality. We believe in crafting digital experiences that not only deliver results but also inspire growth and unleash the full potential of our clients. With a keen eye for detail and a passion for excellence, we strive to be the catalyst for change and the driving force behind our clients‘ digital transformations.",
  },
  social: [
    { id: "facebook", label: "Facebook", href: "https://web.facebook.com/ZER0.T0" },
    { id: "instagram", label: "Instagram", href: "https://www.instagram.com/zeroto.marketing.agency" },
  ],
  provenance: {
    source: "518bc68 client/src/components/aboutUs/AboutUs.jsx, OurPhilosophy/OurPhilosophy.jsx; Footer.jsx social links",
    notes: "Mission keeps the original left single quotation mark in “clients‘”.",
  },
  review: { status: "original-retained", approvedForPublicV3: false, flags: [] },
};
