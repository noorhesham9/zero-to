import { devices } from "@playwright/test";
import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, motionNavigate, pixelClasses } from "./motionHelpers.js";
import { controllerState, evidenceShot, waitForRendererStatus, writeEvidence } from "../rendering/renderHelpers.js";
import { emptySectionArea, expectReadableComposition, expectVisibleFocus, maxWhiteDuring, measureContrast, regionColours } from "./contrastHelpers.js";

// Phase 02.4A — visual fallback correction. Regression tests for the defect found in the Phase 02.4
// evidence (16-context-loss-composition-dom-only.jpg): during an actual WebGL context loss Chromium
// composited the lost shared canvas as opaque white behind the transparent composition section,
// leaving #F5F4F0 text on #FFFFFF (≈1.1:1). These tests measure the compositor output — effective
// background, text, controls and focus ring contrast, white intermediate frames — in every
// renderer state that can be driven in a browser. They fail on the Phase 02.4 code.
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.setTimeout(60_000);

const openComposition = async (page, { waitHybrid = true } = {}) => {
  await gotoMotion(page, "composition", waitHybrid ? { scene: "diagnostic/composition" } : {});
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  if (waitHybrid) await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
};
const sceneVisual = (page) => page.locator("#scene-host").getAttribute("data-scene-visual");
const canvasVisibility = (page) => page.locator("#scene-host canvas").evaluate((canvas) => getComputedStyle(canvas).visibility);

test("normal hybrid composition: live scene, readable text and controls, visible focus", async ({ page }) => {
  await openComposition(page);
  await lab(page, "composition", "seek", 0);
  expect(await sceneVisual(page)).toBe("live");
  expect(await canvasVisibility(page)).toBe("visible");
  const readable = await expectReadableComposition(page, "hybrid");
  const focus = await expectVisibleFocus(page, "hybrid");
  await lab(page, "composition", "seek", 0.75);
  await evidenceShot(page, "a1-normal-hybrid-composition.jpg");
  await writeEvidence("fallback-hybrid.json", { readable, focus });
});

test("actual context loss: the lost canvas is hidden, no white surface, text, controls and focus stay readable", async ({ page }) => {
  await openComposition(page);
  await lab(page, "composition", "seek", 0.75);
  const area = await emptySectionArea(page);
  const watch = await maxWhiteDuring(page, area, async () => {
    expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext())).toBe(true);
    await waitForRendererStatus(page, "context-lost");
    await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
    // The exact trigger of the defect: anything that repaints the lost canvas (here a resize).
    await page.setViewportSize({ width: 1240, height: 720 });
    await page.setViewportSize({ width: 1280, height: 720 });
  });
  expect(watch.frames, "screencast frames observed").toBeGreaterThan(0);
  expect(watch.maxWhiteShare, "no white intermediate frame during loss").toBeLessThan(0.01);
  expect(await sceneVisual(page)).toBe("fallback");
  expect(await canvasVisibility(page)).toBe("hidden");
  // Masks are removed: the whole semantic headline is painted.
  expect(await page.getByTestId("hc-behind").evaluate((el) => getComputedStyle(el).maskImage)).toBe("none");
  const readable = await expectReadableComposition(page, "context lost");
  const focus = await expectVisibleFocus(page, "context lost");
  await evidenceShot(page, "a3-context-loss-fallback.jpg");
  await writeEvidence("fallback-contextLost.json", { readable, focus, screencast: watch });

  // Restoration: no white frame on the way back, the canvas returns, the sphere is drawn again.
  const back = await maxWhiteDuring(page, area, async () => {
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitForRendererStatus(page, "ready");
    await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  });
  expect(back.maxWhiteShare, "no white intermediate frame during restoration").toBeLessThan(0.01);
  expect(await sceneVisual(page)).toBe("live");
  expect(await canvasVisibility(page)).toBe("visible");
  const pose = await lab(page, "composition", "pose");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const sphere = await pixelClasses(page, { x: pose.screen.x - pose.screen.r * 0.3, y: pose.screen.y - pose.screen.r * 0.3, width: pose.screen.r * 0.6, height: pose.screen.r * 0.6 });
  expect(sphere.blue, "sphere rendered after restoration").toBeGreaterThan(sphere.total * 0.5);
  const restored = await expectReadableComposition(page, "restored");
  await evidenceShot(page, "a4-context-restored.jpg");
  await writeEvidence("fallback-restored.json", { readable: restored, screencast: back });
});

test("navigation while the context is lost keeps every view readable, then restores the current scene", async ({ page }) => {
  await openComposition(page);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "context-lost");
  await motionNavigate(page, "hold");
  await expect(page.locator("[data-hold-card='create']")).toBeVisible();
  const hold = await measureContrast(page, page.locator("[data-hold-card='create'] h3"));
  expect(hold.computedRatio).toBeGreaterThanOrEqual(4.5);
  const holdPanel = await regionColours(page, await page.locator(".motion-lab__panel, .hold-grid").first().boundingBox());
  expect(holdPanel.whiteShare).toBeLessThan(0.02);
  await motionNavigate(page, "composition");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  const readable = await expectReadableComposition(page, "navigated while lost");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await writeEvidence("fallback-navigationWhileLost.json", { holdHeading: hold, readable });
});

test("restoration timeout: permanent DOM-only fallback stays readable", async ({ page }) => {
  await openComposition(page);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "context-lost");
  await expectReadableComposition(page, "restoration pending");
  await waitForRendererStatus(page, "failed", 10_000); // restoreTimeoutMs = 5000
  await expect(page.locator("#scene-host canvas")).toHaveCount(0);
  expect(await sceneVisual(page)).toBe("fallback");
  await writeEvidence("fallback-restoreTimeout.json", { readable: await expectReadableComposition(page, "restore timeout"), focus: await expectVisibleFocus(page, "restore timeout") });
});

test("WebGL initialization failure (context creation returns null): readable DOM-only composition", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === "webgl2" || type === "webgl" ? null : original.call(this, type, ...rest);
    };
  });
  await openComposition(page, { waitHybrid: false });
  await waitForRendererStatus(page, "failed");
  expect((await controllerState(page)).error).toContain("Error creating WebGL context");
  expect(await lab(page, "composition", "mode")).toBe("dom-only");
  const readable = await expectReadableComposition(page, "init failure");
  const focus = await expectVisibleFocus(page, "init failure");
  await evidenceShot(page, "a2-webgl-initialization-failure.jpg");
  await writeEvidence("fallback-initFailure.json", { readable, focus });
});

test("renderer chunk download failure: readable DOM-only composition", async ({ page, guard }) => {
  await page.route(/RendererRuntime-[^/]+\.js$/, (route) => route.abort("failed"));
  await openComposition(page, { waitHybrid: false });
  await waitForRendererStatus(page, "failed");
  await writeEvidence("fallback-chunkFailure.json", { readable: await expectReadableComposition(page, "chunk failure") });
  expect(guard.failed.every((entry) => /RendererRuntime/.test(entry))).toBe(true);
  guard.failed.length = 0;
});

test("WebGL 2 unavailable: readable DOM-only composition, no renderer download", async ({ page }) => {
  await page.addInitScript(() => {
    delete window.WebGL2RenderingContext;
  });
  await openComposition(page, { waitHybrid: false });
  await waitForRendererStatus(page, "unsupported");
  await expect(page.locator("#scene-host canvas")).toHaveCount(0);
  await writeEvidence("fallback-unavailable.json", { readable: await expectReadableComposition(page, "WebGL unavailable") });
});

test("renderer loading (runtime chunk held back): readable, no canvas yet, then live", async ({ page }) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(/RendererRuntime-[^/]+\.js$/, async (route) => {
    await held;
    await route.fallback();
  });
  await openComposition(page, { waitHybrid: false });
  await waitForRendererStatus(page, "loading");
  expect(await sceneVisual(page)).toBe("fallback");
  const loading = await expectReadableComposition(page, "loading");
  release();
  await waitForRendererStatus(page, "ready");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  expect(await sceneVisual(page)).toBe("live");
  await writeEvidence("fallback-loading.json", { readable: loading });
});

test("reduced motion: stable readable composition without masks", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("reduced-motion");
  expect(await page.getByTestId("hc-behind").evaluate((el) => getComputedStyle(el).maskImage)).toBe("none");
  const readable = await expectReadableComposition(page, "reduced motion");
  // Context loss under reduced motion is equally safe.
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "context-lost");
  const lost = await expectReadableComposition(page, "reduced motion, context lost");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  await evidenceShot(page, "a5-reduced-motion-fallback.jpg");
  await writeEvidence("fallback-reducedMotion.json", { readable, lost });
});

test("light editorial scene windows keep their light theme in fallback, transparent only while live", async ({ page }) => {
  await openComposition(page);
  // A scoped light editorial window, inserted into the lab content for this check only.
  await page.locator(".hc-section").evaluate((section) => {
    const light = document.createElement("section");
    light.dataset.theme = "editorial";
    light.dataset.scenePresentation = "window";
    light.dataset.testid = "light-window";
    light.style.cssText = "padding:24px;min-height:160px";
    light.innerHTML = "<p><span data-testid='light-text'>Editorial light window text</span></p>";
    section.after(light);
    light.scrollIntoView({ block: "center" });
  });
  const lightWindow = page.getByTestId("light-window");
  const background = () => lightWindow.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await background(), "live: the scene shows through the window").toBe("rgba(0, 0, 0, 0)");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "context-lost");
  expect(await background(), "fallback: editorial white, not forced black").toBe("rgb(245, 244, 240)");
  const text = await measureContrast(page, page.getByTestId("light-text"));
  expect(text.background).toBe("#F5F4F0");
  expect(text.computedRatio).toBeGreaterThanOrEqual(4.5);
  expect(text.paintedRatio).toBeGreaterThanOrEqual(4.5);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  expect(await background()).toBe("rgba(0, 0, 0, 0)");
  await writeEvidence("fallback-lightEditorialWindow.json", { fallbackText: text });
});

test.describe("mobile viewport (Pixel 7 emulation)", () => {
  // eslint-disable-next-line no-unused-vars
  const { defaultBrowserType, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("context loss on a phone-sized viewport: readable, no white surface, restoration", async ({ page }) => {
    await openComposition(page);
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
    await waitForRendererStatus(page, "context-lost");
    await page.setViewportSize({ width: 390, height: 844 }); // repaint while lost
    const lost = await expectReadableComposition(page, "mobile context lost");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitForRendererStatus(page, "ready");
    await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
    await writeEvidence("fallback-mobile.json", { lost, restored: await expectReadableComposition(page, "mobile restored") });
  });
});
