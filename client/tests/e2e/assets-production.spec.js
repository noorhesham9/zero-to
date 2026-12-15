import { test, expect } from "./fixtures.js";

// Phase 02.5 — the normal production build carries the asset and quality infrastructure only as
// lazy code: public routes request no asset loader, no transcoder, no diagnostic fixture and write
// no quality preference; the asset lab and the diagnostic fixtures do not exist.

const PUBLIC = ["/", "/work", "/work/royal-tower", "/work/aghnam-aldera", "/work/efreshha-w-farfeshha", "/work/monstel"];

test("public routes request no asset loader, transcoder or diagnostic fixture", async ({ page }) => {
  const requests = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  for (const path of PUBLIC) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(requests.filter((path) => /Loader|qualityRuntime|basis_transcoder|__diagnostics-assets|\.ktx2$|\.glb$|\.gltf$|\.hdr$/.test(path))).toEqual([]);
  expect(await page.evaluate(() => ["__ZERO_TO_ASSETS__", "__ZERO_TO_QUALITY__"].filter((name) => name in window))).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("zero-to.experience")))).toEqual([]);
});

test("the asset lab and diagnostic fixtures do not exist in the production build", async ({ page, request }) => {
  await page.goto("/__asset-lab/assets");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  // No fixture is served (the SPA fallback answers with the HTML shell, never with model bytes).
  const fixture = await request.get("/__diagnostics-assets/models/marker-ultra.glb");
  expect(fixture.headers()["content-type"] ?? "").not.toMatch(/gltf|octet-stream/);
  const entry = await page.evaluate(() => document.querySelector('script[type="module"]').src);
  const source = await (await request.get(entry)).text();
  for (const marker of ["__diagnostics-assets", "diag/marker", "Asset lab", "__ZERO_TO_ASSETS__", "__ZERO_TO_QUALITY__", "TECHNICAL ASSET AND QUALITY PROTOTYPES"]) {
    expect(source.includes(marker), marker).toBe(false);
  }
});
