import { test, expect } from "../fixtures.js";
import { controllerState, gotoLab, labNavigate, writeEvidence } from "./renderHelpers.js";

// Phase 02.3 — Chromium launched with --disable-webgl --disable-webgl2 (WebGL switched off in the
// browser itself, not an injected script failure). The site must remain complete and usable.

test("with WebGL disabled in the browser the renderer fails once and the site stays complete", async ({ page }) => {
  const webgl2Api = await page.evaluate(() => typeof window.WebGL2RenderingContext);
  await gotoLab(page, "geometry", { waitFor: false });
  // Depending on how the browser disables WebGL, the API is missing (unsupported, nothing
  // downloaded) or present but unable to create a context (failed). Both are DOM-only.
  await expect.poll(() => page.locator("#scene-host").getAttribute("data-renderer-status"), { timeout: 15_000 }).toMatch(/^(unsupported|failed)$/);
  const state = await controllerState(page);
  expect(state.initAttempts).toBeLessThanOrEqual(1);
  await expect(page.locator("canvas")).toHaveCount(0);
  await labNavigate(page, "replacement");
  expect((await controllerState(page)).initAttempts).toBe(state.initAttempts);

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Our Services" })).toBeVisible();
  await page.waitForLoadState("networkidle"); // the homepage asks for its scene; let that settle before leaving
  await page.goto("/work");
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  for (const slug of ["royal-tower", "aghnam-aldera", "efreshha-w-farfeshha", "monstel"]) {
    await page.goto(`/work/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/#contact");
  await page.getByLabel("Name", { exact: true }).fill("Test Visitor");
  await expect(page.getByRole("button", { name: /send message/i })).toBeEnabled();
  await writeEvidence("webgl-disabled-browser.json", { webgl2ApiType: webgl2Api, controller: state });
});
