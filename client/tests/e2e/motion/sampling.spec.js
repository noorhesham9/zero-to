import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, renderSnapshot, waitMotionIdle, waitRenderIdle } from "./motionHelpers.js";

// Phase 02.6 — Gate B: demand-rendered motion is rendered on every display frame and is measured
// only while it is a sustained stream; idle, isolated and sparse invalidations are never samples.
// Diagnostics build, headless Chromium (SwiftShader). FOUNDATION TECHNICAL VALIDATION — NOT FINAL
// ZERO-TO V3 ART DIRECTION.

const sampler = async (page) => (await renderSnapshot(page)).sampler;
const counters = async (page) => (await renderSnapshot(page)).counters;

/** Run `action`, then count display frames (rAF), rendered frames and rAFs with a progress change. */
async function traceMotion(page, start, ms) {
  return page.evaluate(
    async ([startName, duration]) => {
      const rendering = window.__ZERO_TO_RENDERING__;
      const composition = window.__ZERO_TO_MOTION__.labs.composition;
      const rows = [];
      let running = true;
      const step = () => {
        rows.push([rendering.snapshot().counters.frames, composition.value()]);
        if (running) requestAnimationFrame(step);
      };
      composition[startName]();
      requestAnimationFrame(step);
      await new Promise((resolve) => setTimeout(resolve, duration));
      running = false;
      let rendered = 0;
      let changed = 0;
      for (let index = 1; index < rows.length; index += 1) {
        if (rows[index][0] > rows[index - 1][0]) rendered += 1;
        if (rows[index][1] !== rows[index - 1][1]) changed += 1;
      }
      return { displayFrames: rows.length, rendered, progressChanges: changed };
    },
    [start, ms],
  );
}

test("GSAP-driven demand motion renders on every display frame, forward and reverse, and is sampled as active demand", async ({ page }) => {
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await expect.poll(async () => (await renderSnapshot(page)).frameloop).toBe("demand");
  const before = await counters(page);
  const samplesBefore = await sampler(page);
  const forward = await traceMotion(page, "forward", 2800);
  await waitMotionIdle(page);
  const reverse = await traceMotion(page, "reverse", 2800);
  await waitMotionIdle(page);
  const after = await counters(page);
  const samplesAfter = await sampler(page);
  test.info().annotations.push({ type: "trace", description: JSON.stringify({ forward, reverse }) });
  // Phase 02.6 defect: before the keep-alive, R3F rendered every SECOND display frame (73 of 145).
  for (const run of [forward, reverse]) {
    // A meaningful run (the display rate of a loaded SwiftShader worker varies, 20–60 fps).
    expect(run.progressChanges).toBeGreaterThan(30);
    expect(run.rendered).toBeGreaterThanOrEqual(run.progressChanges - 2);
  }
  // Relative to what the machine actually displayed (the first frame of each run starts a stream).
  const changes = forward.progressChanges + reverse.progressChanges;
  expect(after.activeDemandFrames - before.activeDemandFrames).toBeGreaterThanOrEqual(changes * 0.9);
  // Samples: all but the warm-up frames after each reset of the sampler.
  expect(samplesAfter.acceptedBySource["active-demand"] - samplesBefore.acceptedBySource["active-demand"]).toBeGreaterThanOrEqual(changes * 0.6);
  expect(samplesAfter.lastWindow).toMatchObject({ valid: true, source: "active-demand" });
  // Idle afterwards: the keep-alive ends (one extra frame) and nothing more is sampled.
  const idleStart = await renderSnapshot(page);
  await page.waitForTimeout(1500);
  const idleEnd = await renderSnapshot(page);
  expect(idleEnd.counters.frames - idleStart.counters.frames).toBeLessThanOrEqual(1);
  expect(idleEnd.sampler.accepted).toBe(idleStart.sampler.accepted);
});

test("an isolated invalidation and repeated sparse invalidations are never frame-time samples", async ({ page }) => {
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await waitRenderIdle(page);
  const start = await renderSnapshot(page);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.invalidate());
  await page.waitForTimeout(300);
  await page.evaluate(async () => {
    for (let index = 0; index < 20; index += 1) {
      window.__ZERO_TO_RENDERING__.invalidate();
      // Sparse means display frames without an invalidation in between, however slow the display is.
      await new Promise((resolve) => setTimeout(resolve, 100));
      for (let frame = 0; frame < 3; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  await page.waitForTimeout(300);
  const end = await renderSnapshot(page);
  expect(end.counters.frames - start.counters.frames).toBeGreaterThanOrEqual(15); // they did render
  expect(end.sampler.accepted).toBe(start.sampler.accepted); // …but were never samples
  expect(end.sampler.pauses).toBeGreaterThan(start.sampler.pauses);
  expect(end.counters.activeDemandFrames).toBe(start.counters.activeDemandFrames);
  expect(end.counters.demandKeepAlives).toBe(start.counters.demandKeepAlives);
});

test("ScrollTrigger-driven 3D (native wheel scrolling) is an active demand stream", async ({ page }) => {
  await gotoMotion(page, "scroll", { scene: "diagnostic/motion" });
  const before = await renderSnapshot(page);
  await page.mouse.move(640, 400);
  for (let index = 0; index < 60; index += 1) {
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(500);
  const after = await renderSnapshot(page);
  test.info().annotations.push({ type: "scroll", description: JSON.stringify({ frames: after.counters.frames - before.counters.frames, active: after.counters.activeDemandFrames - before.counters.activeDemandFrames, accepted: after.sampler.accepted - before.sampler.accepted }) });
  expect(await lab(page, "scroll", "value")).toBeGreaterThan(0);
  expect(after.counters.activeDemandFrames - before.counters.activeDemandFrames).toBeGreaterThan(10);
  expect(after.counters.frames).toBeGreaterThan(before.counters.frames);
});

test("Hold-driven 3D (Create charging) is an active demand stream and goes idle after release", async ({ page }) => {
  await gotoMotion(page, "hold", { api: "hold-create", scene: "diagnostic/motion" });
  const control = page.locator('[data-hold-card="create"] .hold-control');
  const box = await control.boundingBox();
  // The scene plays its own 3 s ambient animation on entry: only frames after it belong to the hold.
  await waitRenderIdle(page);
  const before = await renderSnapshot(page);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await expect.poll(() => lab(page, "hold-create", "state")).not.toBe("charging");
  await waitRenderIdle(page); // restoration (early release) or completion settles
  const mid = await renderSnapshot(page);
  expect(mid.counters.activeDemandFrames - before.counters.activeDemandFrames).toBeGreaterThan(15);
  await page.waitForTimeout(1000);
  const idle = await renderSnapshot(page);
  expect(idle.counters.frames - mid.counters.frames).toBe(0);
  expect(idle.sampler.accepted).toBe(mid.sampler.accepted);
});

test("a hidden document during demand motion stops rendering and sampling; motion and sampling resume when visible", async ({ page }) => {
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await lab(page, "composition", "forward");
  await page.waitForTimeout(600);
  const before = await renderSnapshot(page);
  expect(before.counters.activeDemandFrames).toBeGreaterThan(0);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await renderSnapshot(page)).frameloop).toBe("never");
  const hidden = await renderSnapshot(page);
  await page.waitForTimeout(600);
  const stillHidden = await renderSnapshot(page);
  expect(stillHidden.counters.frames - hidden.counters.frames).toBeLessThanOrEqual(1);
  expect(stillHidden.sampler.accepted).toBe(hidden.sampler.accepted);
  expect(hidden.sampler.resets.visibility ?? 0).toBeGreaterThan(before.sampler.resets.visibility ?? 0);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(800);
  const resumed = await renderSnapshot(page);
  expect(resumed.counters.activeDemandFrames).toBeGreaterThan(stillHidden.counters.activeDemandFrames + 10);
});

test("context loss during active demand sampling resets the sampler, draws nothing, changes no quality; sampling resumes after restoration", async ({ page }) => {
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await lab(page, "composition", "forward");
  await page.waitForTimeout(500);
  const before = await renderSnapshot(page);
  expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext())).toBe(true);
  await expect.poll(async () => (await renderSnapshot(page)).renderer.status).toBe("context-lost");
  const lost = await renderSnapshot(page);
  expect(lost.sampler.resets["context-lost"] ?? 0).toBeGreaterThan(before.sampler.resets["context-lost"] ?? 0);
  await page.waitForTimeout(500);
  const stillLost = await renderSnapshot(page);
  expect(stillLost.sampler.accepted).toBe(lost.sampler.accepted);
  expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext())).toBe(true);
  await expect.poll(async () => (await renderSnapshot(page)).renderer.status).toBe("ready");
  await waitMotionIdle(page);
  const restored = await renderSnapshot(page);
  expect(restored.identity.rendererId).toBe(before.identity.rendererId);
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(1000);
  const resumed = await renderSnapshot(page);
  expect(resumed.counters.activeDemandFrames).toBeGreaterThan(restored.counters.activeDemandFrames + 10);
  expect(resumed.sampler.accepted).toBeGreaterThan(restored.sampler.accepted);
});

test("reduced motion: the composition jumps to its end state, no sustained stream exists and nothing is sampled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await waitRenderIdle(page);
  const before = await renderSnapshot(page);
  await lab(page, "composition", "forward");
  await page.waitForTimeout(800);
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(800);
  const after = await renderSnapshot(page);
  expect(after.counters.activeDemandFrames).toBe(before.counters.activeDemandFrames);
  expect(after.sampler.accepted).toBe(before.sampler.accepted);
});
