import { paths, sectionHref, sections } from "./routes";

// Primary navigation (spec §8: HOME, WORK, SERVICES, ABOUT, CONTACT).
// Philosophy is reached through About (it sits inside the About section).
// No Pricing entry: Pricing is excluded from V3 (decision 2026-12-11).

export interface NavItem {
  label: string;
  to: string;
  /** Route links get aria-current from the router; section links never claim the current page. */
  kind: "route" | "section";
}

export const primaryNavigation: readonly NavItem[] = [
  { label: "HOME", to: paths.home, kind: "route" },
  { label: "WORK", to: paths.work, kind: "route" },
  { label: "SERVICES", to: sectionHref(sections.services), kind: "section" },
  { label: "ABOUT", to: sectionHref(sections.about), kind: "section" },
  { label: "CONTACT", to: sectionHref(sections.contact), kind: "section" },
];
