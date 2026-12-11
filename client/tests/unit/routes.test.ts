import { describe, expect, it } from "vitest";
import { matchRoutes } from "react-router-dom";
import { paths, publicPaths, routeMeta, sectionHref, sections, SITE_NAME } from "../../src/app/routing/routes";
import { primaryNavigation } from "../../src/app/routing/navigation";
import { projects } from "../../src/content/projects";

// Route registry (Phase 02.2). The same route shape as src/app/router.tsx, matched with
// React Router's own matcher so unknown paths and slugs are proven to reach the catch-all.
const shape = [{ path: "/", children: [{ index: true }, { path: "work" }, { path: "work/:slug" }, { path: "*" }] }];
const leaf = (pathname: string) => matchRoutes(shape, pathname)?.at(-1)?.route;

describe("route registry", () => {
  it("defines exactly the approved public paths", () => {
    expect(publicPaths).toEqual(["/", "/work", "/work/royal-tower", "/work/aghnam-aldera", "/work/efreshha-w-farfeshha", "/work/monstel"]);
  });

  it("matches every public path to its route and unknown paths to the catch-all", () => {
    expect(leaf("/")).toMatchObject({ index: true });
    expect(leaf("/work")).toMatchObject({ path: "work" });
    for (const p of projects) expect(leaf(paths.project(p.slug))).toMatchObject({ path: "work/:slug" });
    for (const unknown of ["/pricing", "/about", "/work/a/b", "/__design-system"]) expect(leaf(unknown)).toMatchObject({ path: "*" });
  });

  it("exposes stable homepage section anchors", () => {
    expect(Object.values(sections)).toEqual(["home", "work", "about", "philosophy", "services", "contact"]);
    expect(sectionHref(sections.contact)).toBe("/#contact");
  });

  it("derives titles and descriptions from verified content", () => {
    expect(routeMeta.home.title).toBe("Zero-To");
    expect(routeMeta.work.title).toBe(`Work — ${SITE_NAME}`);
    expect(routeMeta.notFound.title).toBe(`Page not found — ${SITE_NAME}`);
    for (const p of projects) {
      expect(routeMeta.project(p)).toEqual({ title: `${p.name} — Work — ${SITE_NAME}`, description: p.description });
    }
    expect(routeMeta.home.description).toMatch(/^We are a team of dedicated professionals/);
  });
});

describe("primary navigation", () => {
  it("uses the approved labels in order, without Pricing", () => {
    expect(primaryNavigation.map((item) => item.label)).toEqual(["HOME", "WORK", "SERVICES", "ABOUT", "CONTACT"]);
    expect(primaryNavigation.map((item) => item.to)).toEqual(["/", "/work", "/#services", "/#about", "/#contact"]);
  });
});
