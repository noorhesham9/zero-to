import { describe, expect, it } from "vitest";
import { projects } from "../../src/components/LatestProjects/projects.js";

// The retained campaign data is original committed copy (518bc68) with the unsupported
// outcome clauses removed in Phase 02.0. These tests protect that content contract.

const ORIGINAL_NAMES = ["IDEA ESTATE", "Aghnam Aldera", "efreshha w farfeshha", "monstel"];

// Claims removed in Phase 02.0 because no evidence exists (CONTENT-INVENTORY.md §1).
const UNSUPPORTED_CLAIMS = [
  /qualified leads/i,
  /strong engagement/i,
  /daily orders/i,
  /customer appetite/i,
  /regrowth results/i,
];

describe("campaign data (projects.js)", () => {
  it("keeps exactly the four original campaigns in their original order", () => {
    expect(projects.map((project) => project.name)).toEqual(ORIGINAL_NAMES);
  });

  it("gives every campaign a unique, URL-safe id", () => {
    const ids = projects.map((project) => project.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("fills every required field with non-empty text", () => {
    for (const project of projects) {
      for (const field of ["id", "name", "alt", "description"] as const) {
        expect(typeof project[field]).toBe("string");
        expect(project[field].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("references a bundled WebP thumbnail for every campaign", () => {
    for (const project of projects) {
      expect(typeof project.image).toBe("string");
      expect(project.image).toMatch(/\/assets\/campaigns\/[a-z]+\.webp$/);
    }
    expect(new Set(projects.map((project) => project.image)).size).toBe(projects.length);
  });

  it("describes artwork in the alt text without claiming outcomes", () => {
    for (const project of projects) expect(project.alt).toMatch(/campaign artwork$/);
  });

  it("does not reintroduce the unsupported outcome claims", () => {
    for (const project of projects) {
      for (const claim of UNSUPPORTED_CLAIMS) expect(project.description).not.toMatch(claim);
    }
  });
});
