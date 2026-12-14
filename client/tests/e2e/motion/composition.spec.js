import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, pixelClasses, sample, stats, waitScene } from "./motionHelpers.js";
import { evidenceShot, writeEvidence } from "../rendering/renderHelpers.js";

// Phase 02.4 — Hybrid Composition (owner amendment): real WebGL sphere selectively in front of and
// behind typography, synchronized through one progress value. Verified on the compositor output
// (page screenshots), the renderer framebuffer and DOM hit testing — not on z-index values alone.
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

const ready = async (page) => {
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
};

/** Find progress values where the sphere centre lies over the given segment (centre band). */
async function progressOver(page, segment) {
  const rect = (await lab(page, "composition", "segments"))[segment];
  for (let i = 0; i <= 200; i += 1) {
    const p = i / 200;
    await lab(page, "composition", "seek", p);
    const pose = await lab(page, "composition", "pose");
    const x = pose.screen.x;
    const y = pose.screen.y;
    if (x > rect.left + rect.width * 0.35 && x < rect.left + rect.width * 0.65 && y > rect.top && y < rect.bottom) return { p, pose };
  }
  throw new Error(`sphere never crosses ${segment}`);
}

const inner = (pose, factor = 0.6) => ({ x: pose.screen.x - pose.screen.r * factor, y: pose.screen.y - pose.screen.r * factor, width: pose.screen.r * 2 * factor, height: pose.screen.r * 2 * factor });

test("the sphere is behind 'IN FRONT', in front of 'BEHIND' and in front of the decorative back layer", async ({ page }) => {
  await ready(page);
  const front = await progressOver(page, "front");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const overFront = await pixelClasses(page, inner(front.pose));
  expect(overFront.blue, "sphere visible").toBeGreaterThan(overFront.total * 0.15);
  expect(overFront.white, "text painted over the sphere").toBeGreaterThan(overFront.total * 0.08);
  await evidenceShot(page, "12a-composition-sphere-behind-front-text.jpg");

  const behind = await progressOver(page, "behind");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const overBehind = await pixelClasses(page, inner(behind.pose));
  expect(overBehind.blue, "sphere visible").toBeGreaterThan(overBehind.total * 0.5);
  expect(overBehind.white, "text masked where the sphere is").toBeLessThan(overBehind.total * 0.01);
  // Outside the silhouette the same segment's text is still painted.
  const segment = (await lab(page, "composition", "segments")).behind;
  const outside = await pixelClasses(page, { x: segment.left, y: segment.top, width: Math.max(4, behind.pose.screen.x - behind.pose.screen.r - 4 - segment.left), height: segment.height });
  expect(outside.white).toBeGreaterThan(outside.total * 0.08);
  // The decorative back layer (behind the canvas) renders around the headline and is occluded
  // inside the sphere.
  await expect(page.locator("#scene-host .hc-back")).toBeVisible();
  const headline = await page.locator(".hc-headline").boundingBox();
  const backArea = await pixelClasses(page, { x: 0, y: Math.max(0, headline.y - headline.height), width: page.viewportSize().width, height: headline.height * 3 });
  expect(backArea.orange, "decorative back layer painted").toBeGreaterThan(200);
  // Occlusion proof on the same region: with the canvas hidden the back layer's strokes are there,
  // with the canvas shown the sphere hides them.
  const strokeRegion = inner(behind.pose, 0.9);
  await page.locator("#scene-host canvas").evaluate((canvas) => (canvas.style.visibility = "hidden"));
  const withoutCanvas = await pixelClasses(page, strokeRegion);
  await page.locator("#scene-host canvas").evaluate((canvas) => (canvas.style.visibility = ""));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const withCanvas = await pixelClasses(page, strokeRegion);
  test.info().annotations.push({ type: "back-layer occlusion", description: `orange without canvas ${withoutCanvas.orange}, with canvas ${withCanvas.orange}` });
  expect(withoutCanvas.orange, "back-layer strokes under the sphere").toBeGreaterThan(5);
  expect(withCanvas.orange, "occluded by the sphere").toBeLessThan(withoutCanvas.orange * 0.2);
  await writeEvidence("composition-interleaving-pixels.json", {
    viewport: page.viewportSize(),
    note: "Pixel classes of real page screenshots (compositor output). Regions: inner 60% square of the sphere silhouette.",
    sphereOverFrontText: { progress: front.p, pose: front.pose.screen, pixels: overFront },
    sphereOverBehindText: { progress: behind.p, pose: behind.pose.screen, pixels: overBehind },
    behindTextOutsideSilhouette: outside,
    backLayerBand: backArea,
    backLayerUnderSphere: { canvasHidden: withoutCanvas, canvasShown: withCanvas },
  });
  await evidenceShot(page, "12b-composition-sphere-in-front-of-behind-text.jpg");

  // The framebuffer agrees with the mask circle: sphere at its centre, transparent just outside it.
  const host = await page.locator("#scene-host").boundingBox();
  const fx = (x) => x / host.width;
  const fy = (y) => y / host.height;
  expect((await sample(page, fx(behind.pose.screen.x), fy(behind.pose.screen.y)))[3]).toBe(255);
  expect((await sample(page, fx(behind.pose.screen.x + behind.pose.screen.r + 6), fy(behind.pose.screen.y)))[3]).toBe(0);
});

test("one progress keeps mask and rendered silhouette synchronized forward, reverse, paused and seeking", async ({ page }) => {
  await ready(page);
  const host = await page.locator("#scene-host").boundingBox();
  const check = async () => {
    const pose = await lab(page, "composition", "pose");
    const mask = (await lab(page, "composition", "segments")).mask;
    const centre = await sample(page, pose.screen.x / host.width, pose.screen.y / host.height);
    const outside = await sample(page, (pose.screen.x + pose.screen.r + 6) / host.width, pose.screen.y / host.height);
    return { progress: pose.progress, centreAlpha: centre[3], outsideAlpha: outside[3], radius: Number(mask.match(/([\d.]+)px\)/)?.[1] ?? 0), poseRadius: pose.screen.r };
  };
  const samples = [];
  for (const p of [0.1, 0.3, 0.5, 0.7, 0.9, 0.6, 0.2]) {
    await lab(page, "composition", "seek", p);
    samples.push(await check());
  }
  await lab(page, "composition", "forward");
  for (let i = 0; i < 3; i += 1) {
    await page.waitForTimeout(250);
    await lab(page, "composition", "pause");
    samples.push(await check());
    await lab(page, "composition", "forward");
  }
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(400);
  await lab(page, "composition", "pause");
  samples.push(await check());
  for (const s of samples) {
    expect(s.centreAlpha, `centre at ${s.progress}`).toBe(255);
    expect(s.outsideAlpha, `outside at ${s.progress}`).toBe(0);
    expect(Math.abs(s.radius - s.poseRadius)).toBeLessThan(1.5);
  }
  expect(new Set(samples.map((s) => s.progress.toFixed(2))).size).toBeGreaterThan(6);
});

test("text stays semantic and interactive; decorative layers are hidden and inert", async ({ page }) => {
  await ready(page);
  const behind = await progressOver(page, "behind");
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest(".hc-segment")?.textContent ?? null, [behind.pose.screen.x, behind.pose.screen.y]);
  expect(hit).toBe("BEHIND");
  await expect(page.getByRole("heading", { level: 2, name: "IN FRONT BEHIND" })).toBeVisible();
  const facts = await page.evaluate(() => {
    const back = document.querySelector(".hc-back");
    const fore = document.querySelector(".hc-foreground");
    return {
      backInHost: Boolean(back?.closest("#scene-host")),
      hostHidden: document.getElementById("scene-host").getAttribute("aria-hidden"),
      foreHidden: fore.getAttribute("aria-hidden"),
      forePointer: getComputedStyle(fore).pointerEvents,
      backPointer: getComputedStyle(back).pointerEvents,
      focusables: [...document.querySelectorAll(".hc-back *, .hc-foreground *")].filter((el) => el.tabIndex >= 0).length,
    };
  });
  expect(facts).toEqual({ backInHost: true, hostHidden: "true", foreHidden: "true", forePointer: "none", backPointer: "none", focusables: 0 });
  // Controls in the composition stay clickable; navigation stays above.
  await page.getByRole("button", { name: "Play forward" }).click();
  await expect.poll(() => lab(page, "composition", "value")).toBeGreaterThan(behind.p);
});

for (const [width, height, zoom] of [[320, 640, 1], [375, 812, 1], [390, 844, 1], [768, 1024, 1], [1024, 768, 1], [1440, 900, 1], [1920, 1080, 1], [844, 390, 1], [1280, 720, 2]]) {
  test(`masks stay aligned with the rendered sphere at ${width}×${height}${zoom === 2 ? " with 200% text" : ""}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ready(page);
    if (zoom === 2) await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
    const host = await page.locator("#scene-host").boundingBox();
    for (const p of [0.25, 0.5, 0.75]) {
      await lab(page, "composition", "seek", p);
      await page.evaluate(() => window.dispatchEvent(new Event("resize")));
      const pose = await lab(page, "composition", "pose");
      if (pose.screen.y < 0 || pose.screen.y > host.height) continue; // off screen on very short viewports
      expect((await sample(page, pose.screen.x / host.width, pose.screen.y / host.height))[3], `centre ${p}`).toBe(255);
      const edge = pose.screen.x + pose.screen.r + 6;
      if (edge < host.width) expect((await sample(page, edge / host.width, pose.screen.y / host.height))[3], `edge ${p}`).toBe(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    const headline = await page.locator(".hc-headline").evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(headline.scroll).toBeLessThanOrEqual(headline.client + 1);
    if (width === 390) await evidenceShot(page, "14-composition-mobile-390.jpg");
  });
}

test("DOM-only fallback when WebGL is unavailable: no masks, no decorative layer, full headline", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === "webgl2" || type === "webgl" ? null : original.call(this, type, ...rest);
    };
  });
  await gotoMotion(page, "composition");
  await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", "failed");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  expect(await lab(page, "composition", "mode")).toBe("dom-only");
  await lab(page, "composition", "seek", 0.75);
  const mask = await page.locator(".hc-behind").evaluate((el) => getComputedStyle(el).maskImage);
  expect(mask).toBe("none");
  await expect(page.locator(".hc-back")).toBeHidden();
  const behind = await page.locator(".hc-behind").boundingBox();
  const pixels = await pixelClasses(page, behind);
  expect(pixels.white).toBeGreaterThan(pixels.total * 0.1); // the whole word is painted
  await evidenceShot(page, "15-composition-dom-only-fallback.jpg");
});

test("context loss switches to the readable DOM composition; restoration returns to hybrid", async ({ page }) => {
  await ready(page);
  await lab(page, "composition", "seek", 0.75);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  expect(await page.locator(".hc-behind").evaluate((el) => getComputedStyle(el).maskImage)).toBe("none");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitScene(page, "diagnostic/composition");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  expect(await lab(page, "composition", "value")).toBe(0.75);
});

test("reduced motion: stable, fully readable composition without masks", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await expect.poll(() => lab(page, "composition", "mode")).toBe("reduced-motion");
  expect(await page.locator(".hc-behind").evaluate((el) => getComputedStyle(el).maskImage)).toBe("none");
  await expect(page.locator(".hc-back")).toBeHidden();
});

test("composition stress: 20 forward/reverse reversals leave no listeners or timelines behind", async ({ page }) => {
  await ready(page);
  const base = await stats(page);
  for (let i = 0; i < 20; i += 1) {
    await lab(page, "composition", i % 2 ? "reverse" : "forward");
    await page.waitForTimeout(60);
  }
  await lab(page, "composition", "seek", 0.5);
  const after = await stats(page);
  expect(after.activeTimelines).toBe(0);
  expect(after.channelListeners.composition).toBe(base.channelListeners.composition);
  expect(after.poseListeners).toBe(base.poseListeners);
  expect(after.liveTimelines).toBeLessThanOrEqual(base.liveTimelines + 1);
});
