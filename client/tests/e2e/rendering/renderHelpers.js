import { expect } from "../fixtures.js";

// Helpers for the Phase 02.3 renderer tests (diagnostics build).
// Waiting is always done on observable state (expect.poll on the renderer diagnostics), never on
// fixed sleeps, except where a time window is the thing being measured (idle rendering, frame rate).

export const SCENES = {
  geometry: "diagnostic/geometry",
  replacement: "diagnostic/replacement",
  controlled: "diagnostic/controlled",
};

export const snapshot = (page) => page.evaluate(() => window.__ZERO_TO_RENDERING__?.snapshot() ?? null);
export const events = (page) => page.evaluate(() => window.__ZERO_TO_RENDERING__?.events() ?? []);
export const controllerState = (page) => page.evaluate(() => window.__ZERO_TO_RENDERER_CONTROLLER__?.getState() ?? null);
export const fixtures = (page, method, ...args) =>
  page.evaluate(([name, params]) => window.__ZERO_TO_RENDER_FIXTURES__[name](...params), [method, args]);

export async function rendererStatus(page) {
  return page.locator("#scene-host").getAttribute("data-renderer-status");
}

export async function waitForRendererStatus(page, status, timeout = 15_000) {
  await expect.poll(() => rendererStatus(page), { timeout, message: `renderer status ${status}` }).toBe(status);
}

export async function waitForActive(page, sceneId, timeout = 15_000) {
  await expect
    .poll(async () => (await snapshot(page))?.director?.activeId ?? null, { timeout, message: `active scene ${sceneId}` })
    .toBe(sceneId);
}

export async function waitForDirectorStatus(page, status, timeout = 15_000) {
  await expect.poll(async () => (await snapshot(page))?.director?.status ?? null, { timeout, message: `director ${status}` }).toBe(status);
}

/** Open a lab scene with a full page load. */
export async function gotoLab(page, slug, { waitFor = true } = {}) {
  await page.goto(`/__render-lab/${slug}`);
  await expect(page.getByRole("heading", { level: 1, name: "Render lab" })).toBeVisible();
  if (waitFor && SCENES[slug]) await waitForActive(page, SCENES[slug]);
}

/** Client-side navigation through the lab's own links (the real router and shell). */
export async function labNavigate(page, slug) {
  await page.getByRole("navigation", { name: "Diagnostic scenes" }).getByRole("link", { name: slug, exact: true }).click();
  await expect(page.getByTestId("lab-scene")).toHaveText(slug);
}

/** Read one pixel of the renderer's framebuffer (renders a frame synchronously first). */
export const samplePixel = (page, x = 0.5, y = 0.5) => page.evaluate(([px, py]) => window.__ZERO_TO_RENDERING__.sample(px, py), [x, y]);

/** Dominant colour classification of an RGBA sample. */
export function hue([r, g, b, a]) {
  if (a < 10) return "transparent";
  if (r > g + 40 && r > b + 40) return "orange";
  if (b > r && b > g) return "violet";
  if (g > r && g > b + 60) return "lime";
  return "other";
}

/** Pixel of what is actually on screen (compositor output), via a real page screenshot. */
export async function screenPixel(page, x, y) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(async (base64) => {
    const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(1, 1);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data];
  }, png.toString("base64"));
}

/** Mark the current canvas element and its WebGL context object, to prove identity later. */
export async function markIdentity(page, mark) {
  await page.evaluate((value) => {
    const canvas = document.querySelector("#scene-host canvas");
    canvas.__ztMark = value;
    // getContext() on a canvas that already has a webgl2 context returns that same context object.
    canvas.getContext("webgl2").__ztMark = value;
  }, mark);
}

export const readIdentity = (page) =>
  page.evaluate(() => {
    const canvases = document.querySelectorAll("canvas");
    const canvas = document.querySelector("#scene-host canvas");
    const snap = window.__ZERO_TO_RENDERING__?.snapshot();
    return {
      canvasCount: canvases.length,
      canvasInHost: Boolean(canvas),
      canvasMark: canvas?.__ztMark ?? null,
      contextMark: canvas ? canvas.getContext("webgl2")?.__ztMark ?? null : null,
      ids: snap?.identity ?? null,
      rendererCreations: snap?.counters.rendererCreations ?? null,
      canvasElementsCreated: snap?.counters.canvasElementsCreated ?? null,
      activeId: snap?.director?.activeId ?? null,
    };
  });

/** Write a JSON evidence file when ZT_EVIDENCE_DIR is set (outside Git; selected files are copied later). */
export async function writeEvidence(name, data) {
  const directory = process.env.ZT_EVIDENCE_DIR;
  if (!directory) return;
  const { mkdir, writeFile } = await import("node:fs/promises");
  const path = await import("node:path");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), `${JSON.stringify(data, null, 2)}\n`);
}

export async function evidenceShot(page, name, options = {}) {
  const directory = process.env.ZT_EVIDENCE_DIR;
  if (!directory) return;
  const path = await import("node:path");
  await page.screenshot({ path: path.join(directory, name), type: "jpeg", quality: 78, ...options });
}
