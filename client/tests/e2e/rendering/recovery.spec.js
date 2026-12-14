import { test, expect } from "../fixtures.js";
import {
  SCENES,
  controllerState,
  events,
  evidenceShot,
  fixtures,
  gotoLab,
  hue,
  labNavigate,
  markIdentity,
  readIdentity,
  samplePixel,
  snapshot,
  waitForActive,
  waitForDirectorStatus,
  waitForRendererStatus,
  writeEvidence,
} from "./renderHelpers.js";

// Phase 02.3 — WebGL failure, actual context loss (WEBGL_lose_context) and recovery.
// Injected failures are labelled as such; they are not naturally observed hardware failures.

test.setTimeout(60_000);

test("actual context loss: rendering suspends, the DOM stays usable, the latest scene is restored on the same renderer", async ({ page }) => {
  await gotoLab(page, "geometry");
  await markIdentity(page, "before-loss");
  expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext())).toBe(true);

  await waitForRendererStatus(page, "context-lost");
  await waitForDirectorStatus(page, "suspended");
  let snap = await snapshot(page);
  expect(snap).toMatchObject({ contextLost: true, frameloop: "never" });
  expect(snap.ledger.live).toBe(0); // the scene's GPU resources were released, never treated as valid
  expect(snap.counters.contextLostEvents).toBe(1);
  await evidenceShot(page, "10-context-lost-dom-usable.jpg");

  // The DOM keeps working during the loss; a new route request is remembered, not prepared.
  await labNavigate(page, "replacement");
  expect(await fixtures(page, "loadCount", SCENES.replacement)).toBe(0);
  await expect(page.getByTestId("lab-renderer-status")).toHaveText("context-lost");

  expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext())).toBe(true);
  await waitForRendererStatus(page, "ready");
  await waitForActive(page, SCENES.replacement); // the latest request, not the scene active before the loss
  expect(hue(await samplePixel(page))).toBe("violet");
  const identity = await readIdentity(page);
  expect(identity).toMatchObject({
    canvasCount: 1,
    canvasMark: "before-loss",
    contextMark: "before-loss", // same-context restoration
    rendererCreations: 1,
    canvasElementsCreated: 1,
  });
  snap = await snapshot(page);
  expect(snap.counters.contextRestoredEvents).toBe(1);
  expect(snap.renderer).toMatchObject({ contextLosses: 1, contextRestores: 1 });
  const activations = (await events(page)).filter((e) => e.type === "active").map((e) => e.sceneId);
  expect(activations).toEqual([SCENES.geometry, SCENES.replacement]);
  await evidenceShot(page, "11-context-restored.jpg");
  await writeEvidence("context-loss-and-restore.json", { identity, renderer: snap.renderer, events: await events(page) });
});

test("context loss while a scene is preparing: the preparation is cancelled and redone after restoration", async ({ page }) => {
  await gotoLab(page, "geometry");
  await fixtures(page, "gate", "prepare", SCENES.controlled);
  await labNavigate(page, "controlled");
  await expect.poll(() => fixtures(page, "reached", "prepare", SCENES.controlled)).toBe(true);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForDirectorStatus(page, "suspended");
  expect((await snapshot(page)).ledger.live).toBe(0);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  // The new preparation reaches the same gate; releasing it settles both the cancelled and the new one.
  await fixtures(page, "release", "prepare", SCENES.controlled);
  await waitForActive(page, SCENES.controlled);
  const log = await events(page);
  expect(log.some((e) => e.type === "discard-late" && e.sceneId === SCENES.controlled)).toBe(true);
  expect(log.filter((e) => e.type === "active").map((e) => e.sceneId)).toEqual([SCENES.geometry, SCENES.controlled]);
  expect((await snapshot(page)).ledger.live).toBe(5);
});

test("no restoration within the timeout: DOM-only fallback, then a bounded manual retry", async ({ page }) => {
  await gotoLab(page, "geometry");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "context-lost");
  await waitForRendererStatus(page, "failed", 10_000); // restoreTimeoutMs = 5000
  await expect(page.locator("canvas")).toHaveCount(0);
  expect((await controllerState(page)).error).toBe("WebGL context was not restored");
  await expect(page.getByRole("heading", { level: 1, name: "Render lab" })).toBeVisible();

  const retry = page.getByRole("button", { name: "Retry renderer" });
  await expect(retry).toBeEnabled(); // enabled once the old context was released
  await retry.click();
  await waitForRendererStatus(page, "ready");
  await waitForActive(page, SCENES.geometry);
  const identity = await readIdentity(page);
  expect(identity).toMatchObject({ canvasCount: 1, rendererCreations: 2, canvasElementsCreated: 2, ids: { canvasId: 2, rendererId: 2 } });
  expect(hue(await samplePixel(page))).toBe("orange");
  // The retry budget (maxInitAttempts = 2) is now used up.
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "failed", 10_000);
  await expect(page.getByRole("button", { name: "Retry renderer" })).toHaveCount(0);
});

test("context losses beyond the limit stay DOM-only without retry loops", async ({ page }) => {
  await gotoLab(page, "geometry");
  for (let loss = 1; loss <= 3; loss += 1) {
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
    await waitForRendererStatus(page, "context-lost");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitForRendererStatus(page, "ready");
    await waitForActive(page, SCENES.geometry);
  }
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await waitForRendererStatus(page, "failed");
  const state = await controllerState(page);
  expect(state).toMatchObject({ contextLosses: 4, contextRestores: 3, error: "WebGL context lost too often" });
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Retry renderer" })).toHaveCount(0);
  await labNavigate(page, "replacement");
  expect((await controllerState(page)).initAttempts).toBe(1);
});

test("injected initialization failure (WebGL 2 context creation returns null): the whole site stays usable", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    window.__webglRequests = 0;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (type === "webgl2" || type === "webgl") {
        window.__webglRequests += 1;
        return null;
      }
      return original.call(this, type, ...rest);
    };
  });
  await gotoLab(page, "geometry", { waitFor: false });
  await waitForRendererStatus(page, "failed");
  const state = await controllerState(page);
  expect(state.error).toContain("Error creating WebGL context");
  expect(state.initAttempts).toBe(1);
  await expect(page.locator("canvas")).toHaveCount(0);
  await evidenceShot(page, "09-dom-only-fallback-lab.jpg");

  // No uncontrolled retry while navigating between scenes.
  await labNavigate(page, "replacement");
  await labNavigate(page, "controlled");
  expect((await controllerState(page)).initAttempts).toBe(1);
  const requests = await page.evaluate(() => window.__webglRequests);

  // The public site is complete without WebGL.
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  for (const name of ["IDEA ESTATE", "Aghnam Aldera", "efreshha w farfeshha", "monstel"]) {
    await page.getByRole("link", { name: new RegExp(name, "i") }).first().click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.goBack();
  }
  // Client-side navigation through the whole site made no further WebGL attempt. (three.js calls
  // getContext twice within its one failed construction: once with attributes, once without, to
  // word its error message.)
  expect(await page.evaluate(() => window.__webglRequests)).toBe(requests);
  await page.goto("/"); // a full load of a public route: the renderer is not even activated
  expect(await page.evaluate(() => window.__webglRequests)).toBe(0);
  await expect(page.getByRole("heading", { level: 2, name: /services/i }).first()).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Test Visitor");
  await expect(page.getByRole("button", { name: /send message/i })).toBeEnabled();
  await writeEvidence("injected-init-failure.json", { controller: state, webglContextRequests: requests });
});

test("WebGL 2 API absent: the renderer runtime is never downloaded", async ({ page }) => {
  const runtime = [];
  page.on("request", (request) => {
    if (/RendererRuntime|three\.module/.test(request.url())) runtime.push(request.url());
  });
  await page.addInitScript(() => {
    delete window.WebGL2RenderingContext;
  });
  await gotoLab(page, "geometry", { waitFor: false });
  await waitForRendererStatus(page, "unsupported");
  await labNavigate(page, "replacement");
  expect(runtime).toEqual([]);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("a failed runtime download leaves the site DOM-only without a page error", async ({ page, guard }) => {
  await page.route(/RendererRuntime-[^/]+\.js$/, (route) => route.abort("failed"));
  await gotoLab(page, "geometry", { waitFor: false });
  await waitForRendererStatus(page, "failed");
  expect((await controllerState(page)).error).toMatch(/dynamically imported module|Failed to fetch/i);
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  // The deliberately aborted chunk is the only failed request.
  expect(guard.failed.every((entry) => /RendererRuntime/.test(entry))).toBe(true);
  guard.failed.length = 0;
});
