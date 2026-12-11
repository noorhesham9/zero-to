import { agency } from "../../content/agency";
import { projects } from "../../content/projects";
import type { Project } from "../../content/contracts";

// Centralized route registry (Phase 02.2).
// Every public path, document title and description is defined here and nowhere else.
// Slugs are stable technical identifiers; display names come from the content contracts.

export const SITE_NAME = "Zero-To";

export const paths = {
  home: "/",
  work: "/work",
  project: (slug: string) => `/work/${slug}`,
} as const;

/** Homepage section anchors. Stable ids used by navigation and deep links (/#id). */
export const sections = {
  home: "home",
  work: "work",
  about: "about",
  philosophy: "philosophy",
  services: "services",
  contact: "contact",
} as const;

export type SectionId = (typeof sections)[keyof typeof sections];

/** Link target for a homepage section, usable from any route. */
export const sectionHref = (id: SectionId) => `${paths.home}#${id}`;

export interface RouteMeta {
  title: string;
  description: string;
}

const firstSentence = (text: string) => text.split(/(?<=\.)\s/)[0];

export const routeMeta = {
  // The home title stays the original "Zero-To".
  home: { title: SITE_NAME, description: firstSentence(agency.about.paragraphs[0]) },
  work: {
    title: `Work — ${SITE_NAME}`,
    description: `Campaigns by ${agency.name}: ${projects.map((p) => p.name).join(", ")}.`,
  },
  project: (project: Project): RouteMeta => ({
    title: `${project.name} — Work — ${SITE_NAME}`,
    description: project.description,
  }),
  notFound: { title: `Page not found — ${SITE_NAME}`, description: "The requested page does not exist." },
} satisfies Record<string, RouteMeta | ((project: Project) => RouteMeta)>;

/** Every concrete public path, for tests and documentation. */
export const publicPaths: readonly string[] = [paths.home, paths.work, ...projects.map((p) => paths.project(p.slug))];
