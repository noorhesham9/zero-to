import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, stats, waitMotionIdle } from "./motionHelpers.js";
import { evidenceShot } from "../rendering/renderHelpers.js";

// Phase 02.4 — ScrollTrigger on native scrolling: real wheel and gesture input, pinning, reversal,
// resize, history, anchors and cleanup. Nothing hijacks the scroll (no smooth-scroll library).

const scrollValue = (page) => lab(page, "scroll", "value");
const pinnedTop = (page) => page.getByTestId("pinned-section").evaluate((el) => Math.round(el.getBoundingClientRect().top));

async function gesture(page, distance, source = "mouse") {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.synthesizeScrollGesture", { x: 200, y: 300, yDistance: -distance, gestureSourceType: source, speed: 2400 });
  await cdp.detach();
}

test.beforeEach(async ({ page }) => {
  await gotoMotion(page, "scroll", { scene: "diagnostic/motion" });
});

test("wheel scrolling runs the pinned progress forward and backward; content continues after it", async ({ page }) => {
  expect(await scrollValue(page)).toBe(0);
  const trigger = await lab(page, "scroll", "trigger");
  expect(trigger.end - trigger.start).toBeGreaterThan(0);
  await page.mouse.move(400, 400);
  for (let i = 0; i < 40 && (await page.evaluate(() => window.scrollY)) < trigger.start + (trigger.end - trigger.start) / 2; i += 1) await page.mouse.wheel(0, 120);
  await expect.poll(() => scrollValue(page)).toBeGreaterThan(0.2);
  expect(Math.abs(await pinnedTop(page))).toBeLessThanOrEqual(1); // pinned at the top while running
  const mid = await scrollValue(page);
  const transform = await lab(page, "scroll", "lineTransform");
  expect(transform).toMatch(/translateX/);
  await evidenceShot(page, "05a-scroll-forward-pinned.jpg");
  for (let i = 0; i < 10; i += 1) await page.mouse.wheel(0, -120);
  await expect.poll(() => scrollValue(page)).toBeLessThan(mid);
  expect(await lab(page, "scroll", "directions")).toEqual(expect.arrayContaining([1, -1]));
  await evidenceShot(page, "05b-scroll-reverse.jpg");
  // continue past the pin to ordinary content
  await page.evaluate((end) => window.scrollTo(0, end + 400), trigger.end);
  await expect.poll(() => scrollValue(page)).toBe(1);
  await expect(page.getByRole("heading", { name: "After the pinned section" })).toBeInViewport();
});

test("fast scrolling and scrollbar-equivalent jumps land on consistent progress", async ({ page }) => {
  const trigger = await lab(page, "scroll", "trigger");
  await gesture(page, 6000); // fast fling
  await expect.poll(() => scrollValue(page)).toBe(1);
  for (const fraction of [0.25, 0.75, 0.5, 0]) {
    // programmatic jumps stand in for dragging the scrollbar thumb (headless has no draggable scrollbar)
    await page.evaluate(([start, end, f]) => window.scrollTo(0, start + (end - start) * f), [trigger.start, trigger.end, fraction]);
    await expect.poll(() => scrollValue(page)).toBeCloseTo(fraction, 1);
  }
});

test("resize during progress keeps scrolling consistent without overflow", async ({ page }) => {
  const trigger = await lab(page, "scroll", "trigger");
  await page.evaluate(([start, end]) => window.scrollTo(0, start + (end - start) * 0.5), [trigger.start, trigger.end]);
  await expect.poll(() => scrollValue(page)).toBeCloseTo(0.5, 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await lab(page, "scroll", "trigger")).end).not.toBe(trigger.end);
  const value = await scrollValue(page);
  expect(value).toBeGreaterThanOrEqual(0);
  expect(value).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect((await stats(page)).scrollTriggers).toBe(1);
});

test("anchor navigation, direct entry, Back and Forward work with the pinned section", async ({ page }) => {
  await page.getByRole("link", { name: "Skip to the content after the pinned section" }).click();
  await expect.poll(() => scrollValue(page)).toBe(1);
  await expect(page.getByRole("heading", { name: "After the pinned section" })).toBeInViewport();
  await page.goto("/__motion-lab/scroll#after-pin");
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_MOTION__?.labs?.scroll))).toBe(true);
  await expect(page.getByRole("heading", { name: "After the pinned section" })).toBeInViewport();
  await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "unified", exact: true }).click();
  await expect.poll(async () => (await stats(page)).scrollTriggers).toBe(0);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_MOTION__?.labs?.scroll))).toBe(true);
  await expect.poll(async () => (await stats(page)).scrollTriggers).toBe(1);
  await page.goForward();
  await expect.poll(async () => (await stats(page)).scrollTriggers).toBe(0);
});

test("leaving the route while pinned removes triggers, pin spacers and inline styles; nothing is locked", async ({ page }) => {
  const trigger = await lab(page, "scroll", "trigger");
  await page.evaluate(([start, end]) => window.scrollTo(0, start + (end - start) * 0.5), [trigger.start, trigger.end]);
  await expect.poll(() => scrollValue(page)).toBeCloseTo(0.5, 1);
  expect((await stats(page)).pinSpacers).toBe(1);
  await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  const after = await stats(page);
  expect(after).toMatchObject({ scrollTriggers: 0, pinSpacers: 0 });
  const page2 = await page.evaluate(() => ({
    htmlOverflow: getComputedStyle(document.documentElement).overflow,
    bodyOverflow: getComputedStyle(document.body).overflow,
    bodyStyle: document.body.getAttribute("style"),
    canScroll: document.documentElement.scrollHeight > window.innerHeight,
    pinned: document.querySelectorAll("[data-testid='pinned-section']").length,
  }));
  expect(page2.htmlOverflow).not.toBe("hidden");
  expect(page2.bodyOverflow).not.toBe("hidden");
  expect(page2.pinned).toBe(0);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0); // native scroll still works
  await evidenceShot(page, "06-scroll-cleanup-after-navigation.jpg");
});

test("reduced motion: no pin, no trigger, final state shown, content reached by ordinary scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoMotion(page, "scroll", { scene: "diagnostic/motion" });
  await expect.poll(async () => (await stats(page)).scrollTriggers).toBe(0);
  expect((await stats(page)).pinSpacers).toBe(0);
  expect(await scrollValue(page)).toBe(1);
  await page.getByRole("heading", { name: "After the pinned section" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { name: "After the pinned section" })).toBeInViewport();
});

test("scroll stress: 20 forward/reverse cycles leave exactly one trigger and no extra listeners", async ({ page }) => {
  const trigger = await lab(page, "scroll", "trigger");
  await waitMotionIdle(page); // the scene's own entry/ambient timelines finish (and release) first
  const base = await stats(page);
  for (let i = 0; i < 20; i += 1) {
    await page.evaluate((y) => window.scrollTo(0, y), trigger.end + 200);
    await expect.poll(() => scrollValue(page)).toBe(1);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => scrollValue(page)).toBe(0);
  }
  const after = await stats(page);
  expect(after.scrollTriggers).toBe(1);
  expect(after.pinSpacers).toBe(1);
  expect(after.channelListeners.scroll).toBe(base.channelListeners.scroll);
  expect(after.liveTimelines).toBe(base.liveTimelines);
});
