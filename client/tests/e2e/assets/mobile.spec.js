import { test, expect } from "../fixtures.js";
import { evidenceShot, writeEvidence } from "../rendering/renderHelpers.js";
import { lab } from "../motion/motionHelpers.js";
import { horizontalOverflow } from "../helpers.js";
import { allowAbortedFixtures, gotoAssetLab, quality, renderSnapshot, sample, sceneInfo, setPreference } from "./assetHelpers.js";

// Phase 02.5 — mobile viewport EMULATION (Pixel 7 in Chromium, device pixel ratio 2.625, touch).
// Not a real-device or Safari test; it proves the pixel-ratio caps and the responsive layout.
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.afterEach(({ guard }) => allowAbortedFixtures(guard));

test("pixel-ratio caps per tier on a high-density screen, without renderer recreation or overflow", async ({ page }) => {
  await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
  const identity = (await renderSnapshot(page)).identity;
  const deviceRatio = await page.evaluate(() => window.devicePixelRatio);
  expect(deviceRatio).toBeGreaterThan(2);
  const expected = { ultra: 2, high: 1.7, balanced: 0.975, lite: 0.5 };
  const observed = {};
  for (const [tier, ratio] of Object.entries(expected)) {
    await setPreference(page, tier);
    await expect.poll(async () => (await renderSnapshot(page)).canvas.dpr).toBe(ratio);
    const canvas = (await renderSnapshot(page)).canvas;
    expect(Math.abs(canvas.width - canvas.cssWidth * ratio)).toBeLessThanOrEqual(1); // three.js floors
    observed[tier] = canvas;
  }
  expect((await renderSnapshot(page)).identity).toEqual(identity);
  expect(await horizontalOverflow(page)).toBe(0);
  await writeEvidence("mobile-pixel-ratio.json", { deviceRatio, observed });
});

test("integrated lab on a narrow screen: composition aligned, Lite readable, no overflow", async ({ page }) => {
  await gotoAssetLab(page, "integrated", { scene: "diagnostic/asset-composition" });
  await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await lab(page, "composition", "seek", 0.5);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const host = await page.locator("#scene-host").boundingBox();
  const pose = await lab(page, "composition", "pose");
  expect((await sample(page, pose.screen.x / host.width, pose.screen.y / host.height))[3]).toBe(255);
  expect(await horizontalOverflow(page)).toBe(0);
  await evidenceShot(page, "20b-mobile-integrated.jpg");
  await setPreference(page, "lite");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  await expect(page.getByTestId("hc-behind")).toBeVisible();
  expect((await quality(page, "snapshot")).effectiveTier).toBe("lite");
  expect(await horizontalOverflow(page)).toBe(0);
});
