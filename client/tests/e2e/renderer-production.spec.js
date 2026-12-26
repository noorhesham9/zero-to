import { test, expect } from "./fixtures.js";

// The normal production build. Only the homepage declares a scene (the opening journey). Without
// WebGL 2 it falls back to the DOM, and on every other public route the renderer stays dormant: the
// runtime chunk (three.js + React Three Fiber) is never requested, no canvas or WebGL context
// exists, and the render lab and diagnostic scenes are absent.

const PUBLIC = ["/", "/work", "/work/royal-tower", "/work/aghnam-aldera", "/work/efreshha-w-farfeshha", "/work/monstel"];

test("without WebGL 2 no public route requests the renderer runtime; only the homepage asks for a scene", async ({ page }) => {
  const scripts = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname);
  });
  for (const path of PUBLIC) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", path === "/" ? "unsupported" : "dormant");
    await expect(page.locator("canvas")).toHaveCount(0);
  }
  expect(scripts.filter((path) => /RendererRuntime|three/i.test(path))).toEqual([]);
  // the entry chunk and, on the homepage, the small entrance shell with its diagnostics store
  expect([...new Set(scripts)].filter((path) => !/\/(index|Entrance|renderDiagnostics)-/.test(path))).toEqual([]);
  const globals = await page.evaluate(() => ["__ZERO_TO_RENDERING__", "__ZERO_TO_RENDERER_CONTROLLER__", "__ZERO_TO_RENDER_FIXTURES__"].filter((name) => name in window));
  expect(globals).toEqual([]);
});

test("the render lab and diagnostic scenes do not exist in the production build", async ({ page, request }) => {
  await page.goto("/__render-lab/geometry");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  const entry = await page.evaluate(() => document.querySelector('script[type="module"]').src);
  const source = await (await request.get(entry)).text();
  for (const marker of ["diagnostic/geometry", "Render lab", "__ZERO_TO_RENDERING__", "__ZERO_TO_RENDER_FIXTURES__", "TECHNICAL RENDERING PROTOTYPE"]) {
    expect(source.includes(marker), marker).toBe(false);
  }
});
