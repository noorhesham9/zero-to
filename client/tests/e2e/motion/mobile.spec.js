import { test, expect } from "../fixtures.js";
import { gotoMotion, holdToFull, lab, stats } from "./motionHelpers.js";
import { evidenceShot } from "../rendering/renderHelpers.js";

// Phase 02.4 — touch input on Pixel 7 emulation (CDP Input.dispatchTouchEvent produces real
// pointer events with pointerType "touch"). Emulation only: not a real-device test.

const state = (page, mode) => lab(page, `hold-${mode}`, "state");
// One DevTools session per test: touch state is tracked per session.
const sessions = new WeakMap();
const touch = async (page, type, points) => {
  let cdp = sessions.get(page);
  if (!cdp) {
    cdp = await page.context().newCDPSession(page);
    sessions.set(page, cdp);
  }
  await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
};
const centre = async (page, mode) => {
  const box = await page.locator(`[data-hold-card="${mode}"] .hold-control`).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("touch hold: create persists, decode restores, a second finger cannot take over", async ({ page }) => {
  await gotoMotion(page, "hold", { api: "hold-create", query: "?holdMs=1500", scene: "diagnostic/motion" });
  await page.locator('[data-hold-card="create"] .hold-control').scrollIntoViewIfNeeded();
  const c = await centre(page, "create");
  await touch(page, "touchStart", [{ x: c.x, y: c.y, id: 1 }]);
  await expect.poll(() => state(page, "create")).toBe("charging");
  expect((await lab(page, "hold-create", "owner")).pointerType).toBe("touch");
  await holdToFull(page, "create");
  await touch(page, "touchEnd", []);
  expect(await state(page, "create")).toBe("completed");

  await page.locator('[data-hold-card="decode"] .hold-control').scrollIntoViewIfNeeded();
  const d = await centre(page, "decode");
  await touch(page, "touchStart", [{ x: d.x, y: d.y, id: 1 }]);
  await touch(page, "touchStart", [{ x: d.x, y: d.y, id: 1 }, { x: d.x + 5, y: d.y + 5, id: 2 }]);
  await holdToFull(page, "decode");
  expect(await state(page, "decode")).toBe("active");
  expect((await lab(page, "hold-decode", "owner")).kind).toBe("pointer");
  await touch(page, "touchMove", [{ x: d.x, y: d.y, id: 1 }]); // only finger 2 lifts (CDP diffs the point set): ignored
  expect(await state(page, "decode")).toBe("active");
  await touch(page, "touchEnd", []);
  await expect.poll(() => state(page, "decode"), { timeout: 3000 }).toBe("idle");
  await evidenceShot(page, "07-touch-hold-modes-mobile.jpg");
});

test("touch interruption (touchcancel) resolves safely and clears ownership", async ({ page }) => {
  await gotoMotion(page, "hold", { api: "hold-transform", query: "?holdMs=1500", scene: "diagnostic/motion" });
  await page.locator('[data-hold-card="transform"] .hold-control').scrollIntoViewIfNeeded();
  const t = await centre(page, "transform");
  await touch(page, "touchStart", [{ x: t.x, y: t.y, id: 3 }]);
  await expect.poll(() => state(page, "transform")).toBe("charging");
  await touch(page, "touchCancel", []);
  await expect.poll(() => lab(page, "hold-transform", "lastCancelReason")).toMatch(/pointer-cancel|lost-capture/);
  expect(await lab(page, "hold-transform", "owner")).toBeNull();
  await expect.poll(() => state(page, "transform"), { timeout: 3000 }).toBe("idle");
});

test("touch scrolling drives the pinned progress; the menu opens mid-sequence and scrolling resumes", async ({ page }) => {
  await gotoMotion(page, "scroll", { scene: "diagnostic/motion" });
  const cdp = await page.context().newCDPSession(page);
  const trigger = await lab(page, "scroll", "trigger");
  // Real touch drags (touchstart → touchmove… → touchend). CDP's touch-sourced synthesizeScrollGesture
  // does not scroll in headless Chromium at all (verified on the unchanged /work page too).
  // Touch momentum is over: two equal positions. Without it, a late scroll would be counted twice.
  const settled = async () => {
    let last = -1;
    await expect.poll(async () => {
      const now = await page.evaluate(() => window.scrollY);
      const stable = now === last;
      last = now;
      return stable;
    }, { intervals: [200], timeout: 10_000 }).toBe(true);
  };
  const fling = async (distance) => {
    const from = distance < 0 ? 700 : 250;
    const to = from + distance;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: from, id: 9 }] });
    const steps = 12;
    for (let i = 1; i <= steps; i += 1) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: from + ((to - from) * i) / steps, id: 9 }] });
    // The finger rests before it lifts, so there is no momentum: its distance depends on the frame rate
    // and could carry the page past the pinned section on a loaded machine.
    await page.waitForTimeout(150);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: to + 1, id: 9 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await settled();
  };
  for (let i = 0; i < 8 && (await page.evaluate(() => window.scrollY)) < trigger.start + 150; i += 1) await fling(-400);
  await expect.poll(() => lab(page, "scroll", "value")).toBeGreaterThan(0.02);
  const before = await lab(page, "scroll", "value");
  const scrollY = await page.evaluate(() => window.scrollY);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Site menu" })).toBeVisible();
  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(page.getByRole("dialog", { name: "Site menu" })).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  expect(await lab(page, "scroll", "value")).toBeCloseTo(before, 2);
  await fling(-400);
  await expect.poll(() => lab(page, "scroll", "value")).toBeGreaterThan(before);
  const peak = await lab(page, "scroll", "value");
  await fling(400); // touch scroll back up: progress reverses
  await expect.poll(() => lab(page, "scroll", "value")).toBeLessThan(peak);
  await cdp.detach();
  expect((await stats(page)).scrollTriggers).toBe(1);
});
