import { test, expect } from "../fixtures.js";
import {
  SCENES,
  events,
  fixtures,
  gotoLab,
  hue,
  labNavigate,
  markIdentity,
  readIdentity,
  samplePixel,
  screenPixel,
  snapshot,
  waitForActive,
  waitForDirectorStatus,
  waitForRendererStatus,
  writeEvidence,
} from "./renderHelpers.js";

// Phase 02.3 — shared Canvas, Scene Director lifecycle and cancellation, in a real browser
// (diagnostics build, headless Chromium with SwiftShader WebGL 2). Diagnostic scenes are
// TECHNICAL RENDERING PROTOTYPES — NOT APPROVED V3 ART DIRECTION.

const runtimeRequests = (page) => {
  const urls = [];
  page.on("request", (request) => {
    if (/RendererRuntime|three\.module/.test(request.url())) urls.push(request.url());
  });
  return urls;
};

test("public routes without a scene stay DOM-only; the runtime loads lazily only when a scene is requested", async ({ page }) => {
  const requested = runtimeRequests(page);
  const consoleWarnings = [];
  page.on("console", (message) => {
    if (/multiple instances of three/i.test(message.text())) consoleWarnings.push(message.text());
  });
  await page.goto("/work"); // the homepage declares the opening journey, so it does start the renderer
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", "dormant");
  await page.goto("/work/monstel");
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(requested).toEqual([]);

  await gotoLab(page, "geometry");
  expect(requested.length).toBeGreaterThan(0);
  const snap = await snapshot(page);
  expect(snap.renderer.status).toBe("ready");
  expect(snap.director).toMatchObject({ status: "active", activeId: SCENES.geometry });
  expect(snap.backend.version).toContain("WebGL 2.0");
  test.info().annotations.push({ type: "rendering backend", description: snap.backend.renderer });
  // three.js warns in the console when a second copy of the library registers itself.
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  expect(consoleWarnings).toEqual([]);
  await writeEvidence("backend.json", { backend: snap.backend, initMs: snap.counters.rendererInitMs, canvas: snap.canvas });
});

test("the shared canvas actually draws the diagnostic scene, visibly, behind the DOM", async ({ page }) => {
  await gotoLab(page, "geometry");
  const identity = await readIdentity(page);
  expect(identity).toMatchObject({ canvasCount: 1, canvasInHost: true, rendererCreations: 1, canvasElementsCreated: 1 });
  // Framebuffer: the centre pixel is the orange cube, the corner is transparent (alpha 0).
  expect(hue(await samplePixel(page, 0.5, 0.5))).toBe("orange");
  expect((await samplePixel(page, 0.02, 0.98))[3]).toBe(0);
  // Compositor: the cube is on screen where no DOM panel covers it (between the two lab panels).
  const viewport = page.viewportSize();
  const cubeOnScreen = await screenPixel(page, Math.round(viewport.width * 0.62), Math.round(viewport.height * 0.5));
  expect(hue([...cubeOnScreen.slice(0, 3), 255])).toBe("orange");
});

test("scene replacement keeps the same canvas, renderer and WebGL context across navigation", async ({ page }) => {
  await gotoLab(page, "geometry");
  await markIdentity(page, "first");
  const table = [];
  const record = async (navigation) => {
    const identity = await readIdentity(page);
    table.push({ navigation, ...identity, pixel: hue(await samplePixel(page)) });
    return identity;
  };
  await record("load /__render-lab/geometry");

  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  await record("→ replacement");
  await labNavigate(page, "controlled");
  await waitForActive(page, SCENES.controlled);
  await record("→ controlled");
  await labNavigate(page, "geometry");
  await waitForActive(page, SCENES.geometry);
  await record("→ geometry (restore A)");
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  await waitForDirectorStatus(page, "idle");
  await record("→ /work (real route, no scene)");
  await page.goBack();
  await waitForActive(page, SCENES.geometry);
  await record("Back → geometry");
  await page.goForward();
  await waitForDirectorStatus(page, "idle");
  await record("Forward → /work");

  for (const row of table) {
    expect(row, row.navigation).toMatchObject({
      canvasCount: 1,
      canvasInHost: true,
      canvasMark: "first",
      contextMark: "first",
      ids: { canvasId: 1, rendererId: 1, contextId: 1 },
      rendererCreations: 1,
      canvasElementsCreated: 1,
    });
  }
  expect(table.map((row) => row.pixel)).toEqual(["orange", "violet", "lime", "orange", "transparent", "orange", "transparent"]);
  await writeEvidence("renderer-persistence.json", table);
});

test("repeated requests for the same scene are de-duplicated", async ({ page }) => {
  await gotoLab(page, "geometry");
  const before = await fixtures(page, "loadCount", SCENES.geometry);
  await page.evaluate((id) => {
    for (let i = 0; i < 5; i += 1) window.__ZERO_TO_RENDERING__.request(id);
  }, SCENES.geometry);
  const log = await events(page);
  expect(log.filter((e) => e.type === "dedupe" && e.sceneId === SCENES.geometry).length).toBeGreaterThanOrEqual(5);
  expect(await fixtures(page, "loadCount", SCENES.geometry)).toBe(before);
  expect((await snapshot(page)).director).toMatchObject({ activeId: SCENES.geometry, generation: 1 });
});

test("rapid navigation: the latest request wins and a slow earlier scene never activates", async ({ page }) => {
  await gotoLab(page, "geometry");
  await fixtures(page, "gate", "load", SCENES.replacement);
  await labNavigate(page, "replacement");
  await labNavigate(page, "controlled");
  await waitForActive(page, SCENES.controlled);
  await fixtures(page, "release", "load", SCENES.replacement);
  // The released module load settles and is discarded.
  await expect.poll(async () => (await events(page)).some((e) => e.type === "discard-late" && e.sceneId === SCENES.replacement)).toBe(true);
  const log = await events(page);
  const activations = log.filter((e) => e.type === "active").map((e) => e.sceneId);
  expect(activations).toEqual([SCENES.geometry, SCENES.controlled]);
  expect((await snapshot(page)).director.activeId).toBe(SCENES.controlled);
  expect(hue(await samplePixel(page))).toBe("lime");
  await writeEvidence("cancellation-rapid-navigation.json", log);
});

test("a cancelled preparation releases what it allocated; its late result is disposed", async ({ page }) => {
  await gotoLab(page, "geometry");
  await fixtures(page, "gate", "prepare", SCENES.controlled);
  await labNavigate(page, "controlled");
  await expect.poll(() => fixtures(page, "reached", "prepare", SCENES.controlled)).toBe(true);
  const during = (await snapshot(page)).ledger;
  // geometry scene (2 owned + 2 shared) + controlled scene (geometry, texture, material, timer, listener)
  expect(during.live).toBe(9);
  expect(hue(await samplePixel(page))).toBe("orange"); // the previous scene stays visible while C prepares

  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  const afterCancel = (await snapshot(page)).ledger;
  expect(afterCancel.live).toBe(7); // only scene B: 5 owned + 2 shared; C's five were released
  expect(afterCancel.kinds.timer.live).toBe(0);
  expect(afterCancel.kinds.listener.live).toBe(0);

  await fixtures(page, "release", "prepare", SCENES.controlled);
  await expect.poll(async () => (await events(page)).some((e) => e.type === "discard-late" && e.sceneId === SCENES.controlled)).toBe(true);
  const final = (await snapshot(page)).ledger;
  expect(final.live).toBe(7);
  expect(final.lateRegistrations).toBe(0);
  expect((await snapshot(page)).director.activeId).toBe(SCENES.replacement);
});

test("failed preparation and failed activation are contained; the shell stays usable", async ({ page }) => {
  await gotoLab(page, "geometry");
  await fixtures(page, "failPrepare", SCENES.controlled);
  await labNavigate(page, "controlled");
  await waitForDirectorStatus(page, "failed");
  let snap = await snapshot(page);
  expect(snap.director).toMatchObject({ failedId: SCENES.controlled, activeId: null });
  expect(snap.director.error).toContain("preparation of diagnostic/controlled rejected");
  expect(snap.ledger.live).toBe(0);
  expect(snap.renderer.status).toBe("ready");
  await expect(page.locator("#scene-host canvas")).toHaveCount(1);
  expect(hue(await samplePixel(page))).toBe("transparent");

  await labNavigate(page, "geometry");
  await waitForActive(page, SCENES.geometry);

  await fixtures(page, "failEnter", SCENES.replacement);
  await labNavigate(page, "replacement");
  await waitForDirectorStatus(page, "failed");
  snap = await snapshot(page);
  expect(snap.director).toMatchObject({ failedId: SCENES.replacement, activeId: null });
  expect(snap.director.error).toContain("activation of diagnostic/replacement failed");
  expect(snap.ledger.live).toBe(0);

  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
});

test("navigation while the renderer runtime is still downloading activates only the latest scene", async ({ page }) => {
  let releaseRuntime;
  const held = new Promise((resolve) => (releaseRuntime = resolve));
  await page.route(/RendererRuntime-[^/]+\.js$/, async (route) => {
    await held;
    await route.fallback();
  });
  await gotoLab(page, "none");
  await labNavigate(page, "geometry");
  await waitForRendererStatus(page, "loading");
  await labNavigate(page, "replacement");
  releaseRuntime();
  await waitForActive(page, SCENES.replacement);
  const log = await events(page);
  expect(log.filter((e) => e.type === "request").map((e) => e.sceneId)).toEqual([SCENES.replacement]);
  expect(await fixtures(page, "loadCount", SCENES.geometry)).toBe(0);
});

test("navigation while a scene is loading in a fresh renderer: stale scene never activates", async ({ page }) => {
  await gotoLab(page, "none");
  await fixtures(page, "gate", "load", SCENES.geometry);
  await labNavigate(page, "geometry");
  await waitForDirectorStatus(page, "loading");
  await labNavigate(page, "replacement");
  await labNavigate(page, "controlled");
  await waitForActive(page, SCENES.controlled);
  await fixtures(page, "release", "load", SCENES.geometry);
  await expect.poll(async () => (await events(page)).some((e) => e.type === "discard-late" && e.sceneId === SCENES.geometry)).toBe(true);
  // B was not gated and may legitimately activate before C is requested; the gated, stale A never does.
  const activations = (await events(page)).filter((e) => e.type === "active").map((e) => e.sceneId);
  expect(activations).not.toContain(SCENES.geometry);
  expect(activations.at(-1)).toBe(SCENES.controlled);
  expect((await snapshot(page)).director.activeId).toBe(SCENES.controlled);
});

test("final shutdown while a preparation is pending releases everything", async ({ page }) => {
  await gotoLab(page, "geometry");
  await fixtures(page, "gate", "prepare", SCENES.controlled);
  await labNavigate(page, "controlled");
  await expect.poll(() => fixtures(page, "reached", "prepare", SCENES.controlled)).toBe(true);
  await page.evaluate(() => {
    window.__keptCanvas = document.querySelector("#scene-host canvas");
    window.__keptContext = window.__keptCanvas.getContext("webgl2");
    window.__ZERO_TO_RENDERER_CONTROLLER__.shutdown();
  });
  await waitForRendererStatus(page, "shutdown");
  await expect(page.locator("canvas")).toHaveCount(0);
  // React Three Fiber releases the context (forceContextLoss) and disposes the renderer.
  await expect.poll(() => page.evaluate(() => window.__keptContext.isContextLost())).toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__ZERO_TO_RENDERER_CONTROLLER__.history().some((h) => h.event === "renderer-released")))
    .toBe(true);
  await fixtures(page, "release", "prepare", SCENES.controlled);
  await expect.poll(async () => (await events(page)).some((e) => e.type === "discard-late" && e.sceneId === SCENES.controlled)).toBe(true);
  const final = await snapshot(page);
  expect(final.director.status).toBe("shutdown");
  expect(final.ledger.live).toBe(0);
  expect(final.sharedResources).toBe(0);
  // The DOM is unaffected and navigation still works; no renderer is recreated.
  await labNavigate(page, "replacement");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("#scene-host")).toHaveAttribute("data-renderer-status", "shutdown");
});
