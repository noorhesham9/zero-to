import { test, expect } from "../fixtures.js";
import { SCENES, evidenceShot, gotoLab, hue, samplePixel, snapshot, waitForActive } from "./renderHelpers.js";

// Phase 02.3 — renderer on a mobile viewport (Chromium "Pixel 7" emulation: 412×839, DPR 2.625,
// touch). Emulation only: not a real-device or GPU performance test.

test("the shared canvas renders on a mobile viewport with the pixel ratio capped at 2", async ({ page }) => {
  await gotoLab(page, "geometry");
  const snap = await snapshot(page);
  const viewport = page.viewportSize();
  expect(snap.canvas.dpr).toBe(2);
  expect(snap.canvas.cssWidth).toBe(viewport.width);
  expect(snap.canvas.width).toBe(viewport.width * 2);
  expect(snap.camera.aspect).toBeCloseTo(viewport.width / viewport.height, 3);
  expect(hue(await samplePixel(page))).toBe("orange");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await evidenceShot(page, "05-mobile-scene.jpg");
});

test("the mobile menu opens above the scene and navigation keeps the renderer", async ({ page }) => {
  await gotoLab(page, "geometry");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await expect(menu).toBeVisible();
  await evidenceShot(page, "05b-mobile-menu-above-scene.jpg");
  await menu.getByRole("link", { name: "WORK", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  await expect.poll(async () => (await snapshot(page)).director.status).toBe("idle");
  await page.goBack();
  await waitForActive(page, SCENES.geometry);
  const snap = await snapshot(page);
  expect(snap.counters).toMatchObject({ rendererCreations: 1, canvasElementsCreated: 1 });
});

test("rotating to landscape resizes the canvas and camera", async ({ page }) => {
  await gotoLab(page, "geometry");
  await page.setViewportSize({ width: 839, height: 412 });
  await expect.poll(async () => (await snapshot(page)).canvas.cssWidth).toBe(839);
  const snap = await snapshot(page);
  expect(snap.camera.aspect).toBeCloseTo(839 / 412, 3);
  expect(hue(await samplePixel(page))).toBe("orange");
  await evidenceShot(page, "08-mobile-landscape-resized.jpg");
});
