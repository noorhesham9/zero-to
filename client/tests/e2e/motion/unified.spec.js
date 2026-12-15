import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, renderFrames, renderSnapshot, sample, stats, waitMotionIdle, waitScene } from "./motionHelpers.js";
import { hue } from "../rendering/renderHelpers.js";

// Phase 02.4 — unified motion: one GSAP timeline → one progress → DOM + 3D consumers.
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

const CUBE_AT = { 0: 0.2865, 1: 0.767 }; // projected cube centre x (fraction of width) at progress 0 / 1
// Browsers normalize inline styles ("100.00%" → "100%"), so compare numbers.
const dom = async (page) => {
  const state = await lab(page, "unified", "domState");
  return { x: Number(state.transform.match(/translateX\(([-\d.]+)%\)/)?.[1]), opacity: Number(state.opacity), cssVar: Number(state.cssVar) };
};

test("DOM-only motion runs with no canvas at all (GSAP real runtime)", async ({ page }) => {
  await gotoMotion(page, "dom", { api: "unified" });
  await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", "dormant");
  await expect(page.locator("canvas")).toHaveCount(0);
  await lab(page, "unified", "play");
  await expect.poll(() => lab(page, "unified", "value"), { timeout: 5000 }).toBe(1);
  await expect(page.getByTestId("unified-status")).toHaveText("completed");
  expect(await dom(page)).toEqual({ x: 100, opacity: 1, cssVar: 1 });
  const s = await stats(page);
  expect(s.scheduler.renderRequests).toBe(0); // DOM motion never asks for GPU frames
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("DOM motion keeps working when WebGL is unavailable (injected null context)", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === "webgl2" || type === "webgl" ? null : original.call(this, type, ...rest);
    };
  });
  await gotoMotion(page, "unified");
  await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", "failed");
  await lab(page, "unified", "play");
  await expect.poll(() => lab(page, "unified", "value"), { timeout: 5000 }).toBe(1);
  expect((await dom(page)).x).toBe(100);
});

test("play, pause, resume, reverse, seek and cancel drive DOM and 3D from one progress", async ({ page }) => {
  await gotoMotion(page, "unified", { scene: "diagnostic/motion" });
  await waitMotionIdle(page); // scene entry + ambient timelines finish
  // seek: deterministic DOM and 3D states at 0 / .25 / .5 / .75 / 1, then backwards
  const at = async (value) => {
    await lab(page, "unified", "seek", value);
    return { value: await lab(page, "unified", "value"), dom: (await dom(page)).x, opacity: (await dom(page)).opacity };
  };
  const forward = [];
  for (const value of [0, 0.25, 0.5, 0.75, 1]) forward.push(await at(value));
  const backward = [];
  for (const value of [1, 0.75, 0.5, 0.25, 0]) backward.push(await at(value));
  expect(backward.reverse()).toEqual(forward);
  expect(forward.map((s) => s.dom)).toEqual([0, 25, 50, 75, 100]);
  expect(forward.map((s) => s.opacity)).toEqual([0.35, 0.512, 0.675, 0.838, 1]);
  await lab(page, "unified", "seek", 0);
  expect(hue(await sample(page, CUBE_AT[0], 0.5))).toBe("orange");
  expect((await sample(page, CUBE_AT[1], 0.5))[3]).toBe(0);
  await lab(page, "unified", "seek", 1);
  expect(hue(await sample(page, CUBE_AT[1], 0.5))).toBe("lime"); // position, scale, camera and material followed
  expect((await sample(page, CUBE_AT[0], 0.5))[3]).toBe(0);

  // play → pause → resume → completion
  await lab(page, "unified", "seek", 0);
  await lab(page, "unified", "play");
  await expect.poll(() => lab(page, "unified", "value")).toBeGreaterThan(0.2);
  await lab(page, "unified", "pause");
  const paused = await lab(page, "unified", "value");
  await page.waitForTimeout(300);
  expect(await lab(page, "unified", "value")).toBe(paused);
  await lab(page, "unified", "resume");
  await expect.poll(() => lab(page, "unified", "value"), { timeout: 5000 }).toBe(1);
  // reverse runs back to 0
  await lab(page, "unified", "reverse");
  await expect.poll(() => lab(page, "unified", "value"), { timeout: 5000 }).toBe(0);
  // cancel mid-way keeps the value and stops writing
  await lab(page, "unified", "seek", 0);
  await lab(page, "unified", "play");
  await expect.poll(() => lab(page, "unified", "value")).toBeGreaterThan(0.2);
  await lab(page, "unified", "cancel");
  const cancelled = await lab(page, "unified", "value");
  await page.waitForTimeout(300);
  expect(await lab(page, "unified", "value")).toBe(cancelled);
  expect(cancelled).toBeLessThan(1);
});

test("the demand renderer renders while 3D motion runs and is idle after it completes", async ({ page }) => {
  await gotoMotion(page, "unified", { scene: "diagnostic/motion" });
  await waitMotionIdle(page);
  await page.waitForTimeout(200);
  const beforeIdle = await renderFrames(page);
  await page.waitForTimeout(800);
  expect(await renderFrames(page)).toBe(beforeIdle); // idle before
  await lab(page, "unified", "seek", 0);
  const start = await renderFrames(page);
  // Display frames on which the motion advanced, counted in the page: how many fit into ~1.2 s depends on
  // the machine, but each of them must be rendered.
  await page.evaluate(() => {
    const api = window.__ZERO_TO_MOTION__.labs.unified;
    let last = api.value();
    window.__advanced = 0;
    const tick = () => {
      const value = api.value();
      if (value !== last) window.__advanced += 1;
      last = value;
      if (value < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await lab(page, "unified", "play");
  await expect.poll(() => lab(page, "unified", "value"), { timeout: 10_000 }).toBe(1);
  const during = (await renderFrames(page)) - start;
  const advanced = await page.evaluate(() => window.__advanced);
  test.info().annotations.push({ type: "frames", description: `${during} rendered, ${advanced} display frames with motion` });
  expect(advanced).toBeGreaterThan(3);
  expect(during).toBeGreaterThanOrEqual(advanced - 2);
  await page.waitForTimeout(200);
  const after = await renderFrames(page);
  await page.waitForTimeout(1000);
  expect(await renderFrames(page)).toBe(after); // idle after completion
  const snap = await renderSnapshot(page);
  expect(snap.frameloop).toBe("demand");
  const s = await stats(page);
  expect(s.scheduler.frameSubscribers).toBe(0);
  expect(s.activeTimelines).toBe(0);
});

test("context loss during motion: DOM motion completes, rendering resumes with the current state", async ({ page }) => {
  await gotoMotion(page, "unified", { scene: "diagnostic/motion" });
  await waitMotionIdle(page);
  await lab(page, "unified", "seek", 0);
  await lab(page, "unified", "play");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", "context-lost");
  await expect.poll(() => lab(page, "unified", "value"), { timeout: 5000 }).toBe(1);
  expect((await dom(page)).x).toBe(100);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitScene(page, "diagnostic/motion");
  await waitMotionIdle(page);
  expect(hue(await sample(page, CUBE_AT[1], 0.5))).toBe("lime"); // the restored scene shows the current progress
});

test("leaving the route kills scene-owned and lab-owned timelines (no stale animations)", async ({ page }) => {
  await gotoMotion(page, "unified", { scene: "diagnostic/motion" });
  const live = await stats(page);
  expect(live.scopeOwners).toEqual(expect.arrayContaining(["lab:unified", "scene:diagnostic/motion"]));
  await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  await expect.poll(async () => (await stats(page)).scopeOwners).toEqual([]);
  const after = await stats(page);
  expect(after).toMatchObject({ liveTimelines: 0, activeTimelines: 0, scrollTriggers: 0, ownershipClaims: 0 });
  expect(after.scheduler.frameSubscribers).toBe(0);
});

test("Flip compatibility: a layout change animates from the recorded state and ends at the new layout", async ({ page }) => {
  await gotoMotion(page, "dom", { api: "unified" });
  const result = await lab(page, "unified", "flipCheck");
  expect(result.end).toBeGreaterThan(result.start + 100); // the layout really moved
  expect(result.mid).toBeGreaterThan(result.start); // intermediate frames between the two layouts
  expect(result.mid).toBeLessThanOrEqual(result.end);
  expect(Math.abs(result.done - result.end)).toBeLessThan(1); // ends exactly at the new layout
});
