import { test, expect } from "../fixtures.js";
import {
  SCENES,
  evidenceShot,
  events,
  fixtures,
  gotoLab,
  hue,
  labNavigate,
  markIdentity,
  readIdentity,
  samplePixel,
  snapshot,
  waitForActive,
  waitForRendererStatus,
  writeEvidence,
} from "../rendering/renderHelpers.js";

// Phase 02.4 — hardware GPU smoke test (opt-in: ZT_HARDWARE_GPU=1).
// Runs the installed Google Chrome (Playwright channel "chrome"), HEADED, with a temporary profile
// and default GPU settings (no flags). The renderer string read from WebGL decides whether the run
// is really hardware-accelerated; the test fails if it reports SwiftShader or another software path.

const frameTimes = (page, ms) =>
  page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        const stamps = [];
        const start = performance.now();
        const tick = (now) => {
          stamps.push(now);
          if (now - start < duration) requestAnimationFrame(tick);
          else {
            const deltas = stamps.slice(1).map((value, index) => value - stamps[index]).sort((a, b) => a - b);
            const at = (q) => Number(deltas[Math.min(deltas.length - 1, Math.floor(q * deltas.length))].toFixed(2));
            resolve({ samples: deltas.length, p50: at(0.5), p95: at(0.95), max: Number(deltas.at(-1).toFixed(2)) });
          }
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );

test.setTimeout(180_000);

test("hardware GPU smoke test on the installed Chrome", async ({ page, browser, context }) => {
  const report = { browserVersion: browser.version(), steps: [] };
  const step = (name, data) => report.steps.push({ name, ...data });

  // Browser GPU diagnostics page (chrome://gpu), read-only.
  const gpuPage = await context.newPage();
  await gpuPage.goto("chrome://gpu");
  await gpuPage.waitForTimeout(1500);
  const gpuText = await gpuPage.evaluate(() => {
    const root = document.querySelector("info-view")?.shadowRoot ?? document;
    return root.body ? root.body.innerText : root.textContent ?? "";
  });
  const field = (label) => gpuText.match(new RegExp(`${label}\\s*:\\s*([^\\n]*?)(?=[A-Z][A-Za-z0-9 ()_-]{2,40}\\s*:|\\n|$)`))?.[1]?.trim() ?? null;
  report.chromeGpu = {
    gpu0: field("GPU0"),
    gpu1: field("GPU1"),
    glRenderer: field("GL_RENDERER"),
    glImplementation: field("GL implementation parts"),
    skiaBackend: field("Skia Backend"),
    displayType: field("Display type"),
    playwrightAddedSwiftShaderFallbackFlag: gpuText.includes("--enable-unsafe-swiftshader"),
  };
  await gpuPage.close();

  await gotoLab(page, "geometry");
  const first = await snapshot(page);
  report.backend = first.backend;
  report.viewport = { ...page.viewportSize(), dpr: await page.evaluate(() => window.devicePixelRatio) };
  report.rendererInitMs = first.counters.rendererInitMs;
  expect(first.backend.version).toContain("WebGL 2.0");
  expect(first.backend.renderer).not.toMatch(/SwiftShader|software|llvmpipe|Basic Render/i);
  step("scene A", { pixel: hue(await samplePixel(page)), ids: first.identity });
  expect(hue(await samplePixel(page))).toBe("orange");
  await evidenceShot(page, "01-hardware-gpu-scene-a.jpg");
  await markIdentity(page, "hw");

  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  expect(hue(await samplePixel(page))).toBe("violet");
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("always");
  const continuous = await frameTimes(page, 2000);
  const framesBefore = (await snapshot(page)).counters.frames;
  await page.waitForTimeout(1000);
  const continuousRate = (await snapshot(page)).counters.frames - framesBefore;
  step("scene B continuous", { frameTimesMs: continuous, rendererFramesPerSecond: continuousRate });
  expect(continuousRate).toBeGreaterThan(20);

  // Visibility under Playwright: even with a second tab in front, focus emulation switched off and the
  // window minimized, pages driven by Playwright kept reporting "visible" in this environment. The real
  // tab-switch check therefore runs in an unmodified Chrome (tests/e2e/hardware/tab-switch-check.mjs).
  const other = await context.newPage();
  await other.goto("about:blank");
  await other.bringToFront();
  await other.waitForTimeout(1000);
  step("background tab under Playwright (observation only)", { visibilityState: await page.evaluate(() => document.visibilityState) });
  await other.close();
  await page.bringToFront();

  // Demand rendering: static scene idle.
  await labNavigate(page, "geometry");
  await waitForActive(page, SCENES.geometry);
  await expect.poll(async () => (await snapshot(page)).frameloop).toBe("demand");
  await page.waitForTimeout(300);
  const idleStart = (await snapshot(page)).counters.frames;
  await page.waitForTimeout(1000);
  step("scene A idle", { framesIn1s: (await snapshot(page)).counters.frames - idleStart });
  expect((await snapshot(page)).counters.frames - idleStart).toBe(0);

  // Resize.
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    // Headed Windows Chrome shows a classic scrollbar: the fixed host is the client area, not the window.
    const client = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
    await expect.poll(async () => (await snapshot(page)).canvas.cssWidth).toBe(client.width);
    const snap = await snapshot(page);
    expect(snap.camera.aspect).toBeCloseTo(client.width / client.height, 2);
    step(`resize ${width}x${height}`, { client: `${client.width}x${client.height}`, buffer: `${snap.canvas.width}x${snap.canvas.height}`, aspect: Number(snap.camera.aspect.toFixed(4)) });
  }

  // Replacement and cancellation.
  await fixtures(page, "gate", "prepare", SCENES.controlled);
  await labNavigate(page, "controlled");
  await expect.poll(() => fixtures(page, "reached", "prepare", SCENES.controlled)).toBe(true);
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  await fixtures(page, "release", "prepare", SCENES.controlled);
  await expect.poll(async () => (await events(page)).some((e) => e.type === "discard-late")).toBe(true);
  step("cancellation", { activeId: (await snapshot(page)).director.activeId, ownedLive: (await snapshot(page)).ledger.live });

  // Context loss and restoration.
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "context-lost");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  await waitForActive(page, SCENES.replacement);
  expect(hue(await samplePixel(page))).toBe("violet");
  const identity = await readIdentity(page);
  step("context loss + restore", { identity });
  expect(identity).toMatchObject({ canvasCount: 1, canvasMark: "hw", contextMark: "hw", rendererCreations: 1 });
  await evidenceShot(page, "02-hardware-gpu-scene-b-after-restore.jpg");

  await writeEvidence("hardware-gpu-smoke.json", report);
});
