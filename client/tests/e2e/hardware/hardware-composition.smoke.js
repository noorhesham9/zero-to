import { test, expect } from "../fixtures.js";
import { evidenceShot, snapshot, waitForRendererStatus, writeEvidence } from "../rendering/renderHelpers.js";
import { gotoMotion, lab, pixelClasses, stats } from "../motion/motionHelpers.js";
import { emptySectionArea, expectReadableComposition, expectVisibleFocus, maxWhiteDuring } from "../motion/contrastHelpers.js";

// Phase 02.4A — targeted hardware-accelerated Hybrid Composition smoke test (opt-in: ZT_HARDWARE_GPU=1,
// installed Google Chrome, headed, default GPU settings, no flags). Fails if WebGL reports a software
// renderer. Covers GSAP-driven 3D movement, selective overlap, forward and reverse playback, an actual
// context loss with the readable DOM fallback, restoration, and one renderer/context throughout.
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.setTimeout(180_000);

async function progressOver(page, segment) {
  const rect = (await lab(page, "composition", "segments"))[segment];
  for (let i = 0; i <= 200; i += 1) {
    await lab(page, "composition", "seek", i / 200);
    const pose = await lab(page, "composition", "pose");
    if (pose.screen.x > rect.left + rect.width * 0.35 && pose.screen.x < rect.left + rect.width * 0.65 && pose.screen.y > rect.top && pose.screen.y < rect.bottom) return pose;
  }
  throw new Error(`sphere never crosses ${segment}`);
}
const inner = (pose, f = 0.6) => ({ x: pose.screen.x - pose.screen.r * f, y: pose.screen.y - pose.screen.r * f, width: pose.screen.r * 2 * f, height: pose.screen.r * 2 * f });
const twoFrames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

test("hardware GPU: hybrid composition, context loss fallback and restoration", async ({ page, browser }) => {
  const report = { browserVersion: browser.version(), steps: [] };
  const step = (name, data) => report.steps.push({ name, ...data });

  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  const first = await snapshot(page);
  report.backend = first.backend;
  report.viewport = { ...page.viewportSize(), dpr: await page.evaluate(() => window.devicePixelRatio) };
  expect(first.backend.version).toContain("WebGL 2.0");
  expect(first.backend.renderer).not.toMatch(/SwiftShader|software|llvmpipe|Basic Render/i);
  const identity = first.identity;

  // GSAP-driven 3D movement, forward then reverse.
  await lab(page, "composition", "seek", 0);
  const framesBefore = (await snapshot(page)).counters.frames;
  const x0 = (await lab(page, "composition", "pose")).screen.x;
  await lab(page, "composition", "forward");
  await page.waitForTimeout(1200);
  const xMid = (await lab(page, "composition", "pose")).screen.x;
  const pMid = await lab(page, "composition", "value");
  await expect.poll(() => lab(page, "composition", "value"), { timeout: 6000 }).toBe(1);
  const framesForward = (await snapshot(page)).counters.frames - framesBefore;
  await evidenceShot(page, "a6a-hardware-composition-forward-end.jpg");
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(1200);
  const pReverse = await lab(page, "composition", "value");
  await expect.poll(() => lab(page, "composition", "value"), { timeout: 6000 }).toBe(0);
  await expect.poll(async () => (await stats(page)).activeTimelines).toBe(0);
  const idleStart = (await snapshot(page)).counters.frames;
  await page.waitForTimeout(1000);
  const idleFrames = (await snapshot(page)).counters.frames - idleStart;
  step("gsap forward and reverse", { x0, xMid, pMid, pReverse, rendererFramesForward: framesForward, idleFramesAfter1s: idleFrames });
  expect(xMid).toBeGreaterThan(x0);
  expect(pMid).toBeGreaterThan(0.2);
  expect(pReverse).toBeLessThan(0.8);
  expect(framesForward).toBeGreaterThan(30);
  expect(idleFrames).toBe(0);

  // Selective overlap on the hardware compositor.
  const front = await progressOver(page, "front");
  await twoFrames(page);
  const overFront = await pixelClasses(page, inner(front));
  await evidenceShot(page, "a6b-hardware-sphere-behind-front-text.jpg");
  const behind = await progressOver(page, "behind");
  await twoFrames(page);
  const overBehind = await pixelClasses(page, inner(behind));
  await evidenceShot(page, "a6c-hardware-sphere-in-front-of-behind-text.jpg");
  step("selective overlap", { overFront, overBehind });
  expect(overFront.blue).toBeGreaterThan(overFront.total * 0.15);
  expect(overFront.white).toBeGreaterThan(overFront.total * 0.08);
  expect(overBehind.blue).toBeGreaterThan(overBehind.total * 0.9);
  expect(overBehind.white).toBeLessThan(overBehind.total * 0.01);

  // Actual context loss: readable DOM fallback, no white frame, also across a repaint.
  const area = await emptySectionArea(page);
  const loss = await maxWhiteDuring(page, area, async () => {
    expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext())).toBe(true);
    await waitForRendererStatus(page, "context-lost");
    await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
    await page.setViewportSize({ width: 1240, height: 720 });
    await page.setViewportSize({ width: 1280, height: 720 });
  });
  const readableLost = await expectReadableComposition(page, "hardware context lost");
  const focusLost = await expectVisibleFocus(page, "hardware context lost");
  await evidenceShot(page, "a6d-hardware-context-loss-fallback.jpg");
  step("context loss", { screencast: loss, readable: readableLost, focus: focusLost });
  expect(loss.frames).toBeGreaterThan(0);
  expect(loss.maxWhiteShare).toBeLessThan(0.01);

  // Restoration on the same renderer and canvas.
  const back = await maxWhiteDuring(page, area, async () => {
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitForRendererStatus(page, "ready");
    await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  });
  await lab(page, "composition", "seek", 0.75);
  await twoFrames(page);
  const pose = await lab(page, "composition", "pose");
  const sphere = await pixelClasses(page, inner(pose, 0.3));
  const readableRestored = await expectReadableComposition(page, "hardware restored");
  await evidenceShot(page, "a6e-hardware-context-restored.jpg");
  const last = await snapshot(page);
  step("restoration", { screencast: back, sphere, readable: readableRestored, identity: last.identity, counters: { rendererCreations: last.counters.rendererCreations, canvasElementsCreated: last.counters.canvasElementsCreated, contextLostEvents: last.counters.contextLostEvents, contextRestoredEvents: last.counters.contextRestoredEvents } });
  expect(back.maxWhiteShare).toBeLessThan(0.01);
  expect(sphere.blue).toBeGreaterThan(sphere.total * 0.5);
  expect(await page.locator("canvas").count()).toBe(1);
  expect(last.counters.rendererCreations).toBe(1);
  expect(last.counters.canvasElementsCreated).toBe(1);
  expect(last.identity.canvasId).toBe(identity.canvasId);
  expect(last.identity.rendererId).toBe(identity.rendererId);
  report.pass = true;
  await writeEvidence("hardware-composition-smoke.json", report);
});
