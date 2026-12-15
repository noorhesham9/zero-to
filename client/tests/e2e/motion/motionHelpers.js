import { expect } from "../fixtures.js";

// Helpers for the Phase 02.4 motion, interaction and composition tests (diagnostics build).
// Waits are expect.poll on observable state; fixed waits appear only where a time window is the
// thing being measured (idle frames) or where a hold must be physically held for its charge time.

export const stats = (page) => page.evaluate(() => window.__ZERO_TO_MOTION__.stats());
export const motionLog = (page) => page.evaluate(() => window.__ZERO_TO_MOTION__.events());
export const lab = (page, name, method, ...args) =>
  page.evaluate(([labName, fn, params]) => window.__ZERO_TO_MOTION__.labs[labName][fn](...params), [name, method, args]);
export const renderSnapshot = (page) => page.evaluate(() => window.__ZERO_TO_RENDERING__?.snapshot() ?? null);
export const sample = (page, x, y) => page.evaluate(([px, py]) => window.__ZERO_TO_RENDERING__.sample(px, py), [x, y]);

export async function gotoMotion(page, slug, { api = slug, query = "", scene = undefined } = {}) {
  await page.goto(`/__motion-lab/${slug}${query}`);
  await expect(page.getByRole("heading", { level: 1, name: "Motion lab" })).toBeVisible();
  if (api) await expect.poll(() => page.evaluate((name) => Boolean(window.__ZERO_TO_MOTION__?.labs?.[name]), api)).toBe(true);
  if (scene) await waitScene(page, scene);
}

export async function waitScene(page, sceneId, timeout = 15_000) {
  await expect.poll(async () => (await renderSnapshot(page))?.director?.activeId ?? null, { timeout, message: `scene ${sceneId}` }).toBe(sceneId);
}

export async function motionNavigate(page, slug) {
  await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: slug, exact: true }).click();
}

/**
 * Keep holding until the machine reports full progress (create: "completed", others: "active").
 * Phase 02.6 Gate E: a hold advances on delivered frames (at most 100 ms per frame), so a busy machine
 * needs more wall time than the charge. Waiting a fixed time tests the machine's load, not the hold.
 * Callers still assert completions, so an extra, missing or early completion fails the test.
 */
export async function holdToFull(page, mode, timeout = 20_000) {
  await expect
    .poll(() => lab(page, `hold-${mode}`, "state"), { timeout, intervals: [20, 50, 100], message: `hold-${mode} reaches full progress` })
    .toBe(mode === "create" ? "completed" : "active");
  expect(await lab(page, `hold-${mode}`, "progress")).toBe(1);
}

/** Start-up work (first frames, resize, fonts) is over: no new rendered frame in 600 ms. */
export async function waitRenderIdle(page, timeout = 20_000) {
  const frames = () => page.evaluate(() => window.__ZERO_TO_RENDERING__.snapshot().counters.frames);
  let last = -1;
  await expect.poll(async () => {
    const now = await frames();
    const idle = now === last;
    last = now;
    return idle;
  }, { timeout, intervals: [600], message: "the demand renderer is idle" }).toBe(true);
}

export async function waitMotionIdle(page, timeout = 10_000) {
  await expect.poll(async () => (await stats(page)).activeTimelines, { timeout, message: "no active timelines" }).toBe(0);
}

export const renderFrames = async (page) => (await renderSnapshot(page))?.counters.frames ?? 0;

/** Classify the pixels of a screen region (compositor output) into colour classes. */
export async function pixelClasses(page, clip) {
  const png = await page.screenshot({ clip: { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.max(1, Math.round(clip.width)), height: Math.max(1, Math.round(clip.height)) } });
  return page.evaluate(async (base64) => {
    const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const counts = { white: 0, blue: 0, orange: 0, dark: 0, other: 0, total: 0 };
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      counts.total += 1;
      if (r > 215 && g > 215 && b > 210) counts.white += 1;
      else if (b > r + 50 && b > g + 30) counts.blue += 1;
      else if (r > 180 && g > 70 && g < 170 && b < 120) counts.orange += 1;
      else if (r < 40 && g < 40 && b < 50) counts.dark += 1;
      else counts.other += 1;
    }
    return counts;
  }, png.toString("base64"));
}
