import { describe, expect, it } from "vitest";
import { projects, findProjectBySlug, nextProject, projectPosition } from "../../src/content/projects";
import { services } from "../../src/content/services";
import { agency } from "../../src/content/agency";

// Content contracts (Phase 02.2). Everything here is original committed copy (518bc68) with
// the unsupported outcome clauses removed in Phase 02.0. These tests protect that contract.

const ORIGINAL_NAMES = ["IDEA ESTATE", "Aghnam Aldera", "efreshha w farfeshha", "monstel"];
const SLUGS = ["royal-tower", "aghnam-aldera", "efreshha-w-farfeshha", "monstel"];
const ORIGINAL_SERVICES = ["Web Development", "Branding", "Social Media", "Creative", "Media", "Marketing"];
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// File lists resolved by Vite at test time (no Node file APIs needed).
const PUBLIC_JPEGS = Object.keys(import.meta.glob("../../public/*.jpeg")).map((path) => path.replace("../../public", ""));
const SOURCE_TEXT = import.meta.glob<string>("../../src/**/*.{ts,tsx,js,jsx}", { query: "?raw", import: "default", eager: true });
const SOURCE_FILES = Object.keys(import.meta.glob("../../src/**/*"));

// Claims removed in Phase 02.0 because no evidence exists (CONTENT-INVENTORY.md §1).
const UNSUPPORTED_CLAIMS = [/qualified leads/i, /strong engagement/i, /daily orders/i, /customer appetite/i, /regrowth results/i];

const allText = () => JSON.stringify({ projects, services, agency });

describe("projects", () => {
  it("keeps exactly the four original campaigns in their original order", () => {
    expect(projects.map((p) => p.name)).toEqual(ORIGINAL_NAMES);
  });

  it("uses the approved stable slugs and unique, URL-safe ids and slugs", () => {
    expect(projects.map((p) => p.slug)).toEqual(SLUGS);
    for (const key of ["id", "slug"] as const) {
      const values = projects.map((p) => p[key]);
      expect(new Set(values).size).toBe(values.length);
      for (const value of values) expect(value).toMatch(KEBAB);
    }
  });

  it("fills every required text field", () => {
    for (const p of projects) {
      for (const value of [p.id, p.slug, p.name, p.description, p.artwork.alt, p.provenance.source]) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("references a bundled 760² WebP thumbnail and an existing original artwork file", () => {
    for (const p of projects) {
      expect(p.artwork.thumbnail.src).toMatch(/\/assets\/campaigns\/[a-z]+\.webp$/);
      expect(p.artwork.thumbnail).toMatchObject({ width: 760, height: 760 });
      expect(p.artwork.original.src).toMatch(/^\/project\d\w*\.jpeg$/);
      expect(PUBLIC_JPEGS).toContain(p.artwork.original.src);
      expect(p.artwork.original.width).toBeGreaterThan(p.artwork.thumbnail.width);
    }
    expect(new Set(projects.map((p) => p.artwork.thumbnail.src)).size).toBe(projects.length);
  });

  it("describes artwork in the alt text without claiming outcomes", () => {
    for (const p of projects) expect(p.artwork.alt).toMatch(/campaign artwork$/);
  });

  it("does not reintroduce the unsupported outcome claims", () => {
    for (const p of projects) for (const claim of UNSUPPORTED_CLAIMS) expect(p.description).not.toMatch(claim);
  });

  it("keeps naming discrepancies recorded, not resolved, and nothing approved for public V3", () => {
    for (const p of projects) {
      expect(p.nameVariants).toContain(p.name);
      expect(p.review.approvedForPublicV3).toBe(false);
    }
    expect(findProjectBySlug("aghnam-aldera")?.nameVariants).toEqual(["Aghnam Aldera", "Aghnam Al-Deira"]);
    expect(findProjectBySlug("efreshha-w-farfeshha")?.nameVariants).toContain("Efreshhaa w Farfeshhaa");
  });

  it("maps slugs to projects, wraps the next-project link and formats positions", () => {
    expect(findProjectBySlug("royal-tower")?.name).toBe("IDEA ESTATE");
    expect(findProjectBySlug("idea-estate")).toBeUndefined();
    expect(findProjectBySlug(undefined)).toBeUndefined();
    expect(projects.map((p) => nextProject(p).slug)).toEqual([...SLUGS.slice(1), SLUGS[0]]);
    expect(projects.map(projectPosition)).toEqual(["01 / 04", "02 / 04", "03 / 04", "04 / 04"]);
  });
});

describe("services", () => {
  it("keeps the six original services in order with unique ids", () => {
    expect(services.map((s) => s.title)).toEqual(ORIGINAL_SERVICES);
    const ids = services.map((s) => s.id);
    expect(new Set(ids).size).toBe(6);
    for (const id of ids) expect(id).toMatch(KEBAB);
  });

  it("flags the known definition mismatches and approves nothing for public V3", () => {
    for (const title of ["Creative", "Media", "Marketing"]) {
      expect(services.find((s) => s.title === title)?.review.flags.join(" ")).toMatch(/mismatch/);
    }
    for (const s of services) expect(s.review.approvedForPublicV3).toBe(false);
  });
});

describe("agency", () => {
  it("keeps the original philosophy wording, not the rejected rewording", () => {
    expect(agency.philosophy.heading).toBe("Our Customers Are Our Partners");
    expect(allText()).not.toMatch(/Our clients are our partners/i);
  });

  it("keeps the original About heading and three paragraphs", () => {
    expect(agency.about.heading).toBe("Discover The Journey Behind Our Brand");
    expect(agency.about.paragraphs).toHaveLength(3);
  });

  it("lists only the verified social profiles", () => {
    expect(agency.social.map((s) => s.href)).toEqual([
      "https://web.facebook.com/ZER0.T0",
      "https://www.instagram.com/zeroto.marketing.agency",
    ]);
  });
});

describe("no fabricated or excluded content", () => {
  it("contains no Pricing, prices, metrics, team members, phone numbers or e-mail addresses", () => {
    const text = allText();
    expect(text).not.toMatch(/pricing|price|package|EGP|\bplans?\b/i);
    expect(text).not.toMatch(/\d+\s?%|\d{2,}\+|\bclients served\b/i);
    expect(text).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);
    expect(text).not.toMatch(/\+?20\s?1\d{9}|01[0125]\d{8}/);
    expect(text).not.toMatch(/From zero to impact/i);
  });

  it("has no Pricing module, import or asset reference anywhere in the source tree", () => {
    expect(Object.keys(SOURCE_TEXT).length).toBeGreaterThan(10);
    for (const file of SOURCE_FILES) expect(file).not.toMatch(/pricing/i);
    for (const [file, text] of Object.entries(SOURCE_TEXT)) {
      expect(text, file).not.toMatch(/Pricing\.(jsx|tsx|css)|from\s+["'][^"']*pricing|MoonPricing|marsPricing|jubiterpricing|PricingbackG|Plans\.pdf/i);
    }
  });
});
