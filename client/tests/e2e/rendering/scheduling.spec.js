import { test, expect } from "../fixtures.js";
import { SCENES, gotoLab, labNavigate, snapshot, waitForActive, writeEvidence } from "./renderHelpers.js";

// Phase 02.3 — render scheduling, camera and viewport (diagnostics build, headless Chromium).
// Frame counts come from React Three Fiber's loop (one useFrame subscriber counts every rendered
// frame). Idle checks measure a fixed time window on purpose: idleness is what is measured.

const frames = async (page) => (await snapshot(page)).counters.frames;
const framesDuring = async (page, ms) => {
  const start = await frames(page);
  await page.waitForTimeout(ms);
  return (await frames(page)) - start;
};

test("a static scene renders on demand and then stays idle", async ({ page }) => {
  await gotoLab(page, "geometry");
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("demand");
  await page.waitForTimeout(300); // let pending invalidations settle
  expect(await framesDuring(page, 1000)).toBe(0);
});

test("explicit invalidation renders a new frame, then the scene is idle again", async ({ page }) => {
  await gotoLab(page, "geometry");
  await page.waitForTimeout(300);
  const before = await frames(page);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.invalidate());
  await expect.poll(() => frames(page)).toBeGreaterThan(before);
  await page.waitForTimeout(200);
  expect(await framesDuring(page, 800)).toBe(0);
});

test("continuous mode runs only while the continuous scene is active, and no duplicate loop appears", async ({ page }) => {
  await gotoLab(page, "geometry");
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("always");
  const firstRate = await framesDuring(page, 1000);
  expect(firstRate).toBeGreaterThan(20);

  await labNavigate(page, "geometry");
  await waitForActive(page, SCENES.geometry);
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("demand");
  await page.waitForTimeout(300);
  expect(await framesDuring(page, 1000)).toBe(0);

  // Five more activations of the continuous scene must not stack render loops.
  for (let i = 0; i < 5; i += 1) {
    await labNavigate(page, "replacement");
    await waitForActive(page, SCENES.replacement);
    await labNavigate(page, "geometry");
    await waitForActive(page, SCENES.geometry);
  }
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  const laterRate = await framesDuring(page, 1000);
  expect(laterRate / firstRate).toBeLessThan(1.5);
  await writeEvidence("frame-rates.json", { continuousFirstRatePerSecond: firstRate, continuousAfterFiveReactivations: laterRate, staticIdleFramesPerSecond: 0 });
});

test("reduced motion keeps the continuous scene static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoLab(page, "replacement");
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("demand");
  await page.waitForTimeout(300);
  expect(await framesDuring(page, 1000)).toBe(0);
});

test("a hidden document suspends rendering and resumes without a second loop (synthetic visibility)", async ({ page }) => {
  await gotoLab(page, "replacement");
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("always");
  const visibleRate = await framesDuring(page, 1000);
  // Headless Chromium cannot hide a page; this overrides visibilityState and dispatches the event.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("never");
  expect(await framesDuring(page, 800)).toBeLessThanOrEqual(1);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("always");
  const resumedRate = await framesDuring(page, 1000);
  expect(resumedRate).toBeGreaterThan(20);
  expect(resumedRate / visibleRate).toBeLessThan(1.5);
});

test("viewport changes resize the drawing buffer and update the camera aspect", async ({ page }) => {
  await gotoLab(page, "geometry");
  const results = [];
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(async () => (await snapshot(page)).canvas.cssWidth).toBe(width);
    await expect.poll(async () => (await snapshot(page)).canvas.cssHeight).toBe(height);
    const snap = await snapshot(page);
    expect(snap.camera.aspect).toBeCloseTo(width / height, 3);
    expect(snap.canvas.width).toBe(Math.round(width * snap.canvas.dpr));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
    results.push({ viewport: `${width}×${height}`, buffer: `${snap.canvas.width}×${snap.canvas.height}`, aspect: Number(snap.camera.aspect.toFixed(4)) });
  }
  await writeEvidence("viewport-resizing.json", results);
});
