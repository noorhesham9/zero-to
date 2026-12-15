import { test, expect } from "../fixtures.js";
import { evidenceShot, waitForRendererStatus, writeEvidence } from "../rendering/renderHelpers.js";
import { expectReadableComposition } from "../motion/contrastHelpers.js";
import { holdToFull, lab } from "../motion/motionHelpers.js";
import { allowAbortedFixtures, assets, gotoAssetLab, quality, recordRequests, renderSnapshot, sceneInfo, setPreference, throttle, waitScene } from "./assetHelpers.js";

// Phase 02.6 — the complete Foundation as ONE session (the 24-step integrated journey): real assets,
// scenes, transitions, motion, holds, composition, quality, context loss, cleanup. No mocks.
// FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.

test.setTimeout(180_000);
test.afterEach(({ guard }) => allowAbortedFixtures(guard));

const COMPOSITION = "diagnostic/asset-composition";
const ASSETS = "diagnostic/assets";
const go = (page, slug) => page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: slug, exact: true }).click();
const motionStats = (page) => page.evaluate(() => window.__ZERO_TO_MOTION__.stats());
const holdState = (page, mode) => lab(page, `hold-${mode}`, "state");

async function journey(page, { network = null, label }) {
  const steps = [];
  const requests = recordRequests(page);
  let identity = null;
  const step = async (number, name, facts = {}) => {
    const render = await renderSnapshot(page);
    steps.push({ step: number, name, activeScene: render?.director?.activeId ?? null, identity: render?.identity ?? null, renderer: render?.renderer?.status ?? null, memory: render?.memory ?? null, ...facts });
    if (identity && render?.identity?.rendererId) expect(render.identity, `identity at step ${number}`).toEqual(identity);
  };
  const press = async (mode) => {
    const control = page.locator(`[data-hold-card="${mode}"] .hold-control`);
    await control.focus();
    await page.keyboard.down("Enter");
    await expect.poll(() => holdState(page, mode)).toBe("charging");
  };

  // 1 readable DOM shell, no scene
  await gotoAssetLab(page, "dom?transition=1&holdMs=1500");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect((await renderSnapshot(page))?.director?.activeId ?? null).toBeNull();
  if (network) await throttle(page, network.bytesPerSecond, network.latency);
  await step(1, "readable DOM shell, no scene");
  // 2 required assets with real progress
  await page.getByRole("button", { name: "Load fixture batch" }).click();
  const progress = page.getByTestId("asset-progress");
  // KTX2 (format support) and the HDR environment (PMREM) need a renderer, which a DOM-only page does
  // not start: the progress honestly stays at 4 of 6 until the first scene starts it.
  await expect(progress).toContainText("4/6 ready", { timeout: 60_000 });
  await go(page, "assets");
  await waitScene(page, ASSETS, 60_000);
  await expect(progress).toHaveAttribute("data-phase", "ready", { timeout: 60_000 });
  await expect(progress).toContainText("6/6 ready");
  await step(2, "every fixture ready (real progress: 4/6 without a renderer, 6/6 with it)", { progress: (await progress.innerText()).split("\n")[0] });
  // 3 activate a 3D scene
  await go(page, "integrated");
  await waitScene(page, COMPOSITION, 60_000);
  await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  identity = (await renderSnapshot(page)).identity;
  await setPreference(page, "high");
  await step(3, "composition scene active (GLB + shared KTX2 texture)");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await evidenceShot(page, `j-${label}-03-scene-active.jpg`);
  // 4+5 motion, quality change during motion
  await lab(page, "composition", "forward");
  await expect.poll(() => lab(page, "composition", "value")).toBeGreaterThan(0.2);
  const before = await lab(page, "composition", "value");
  await quality(page, "setPreference", "ultra");
  await expect.poll(async () => (await sceneInfo(page)).markerVariant, { timeout: 30_000 }).toBe("ultra");
  expect(await lab(page, "composition", "value")).toBeGreaterThanOrEqual(before);
  await evidenceShot(page, `j-${label}-05-quality-during-motion.jpg`);
  await step(5, "synchronized motion kept its progress through High → Ultra", { before, after: await lab(page, "composition", "value") });
  // 6+7 Hold to Create persists
  await press("create");
  await holdToFull(page, "create");
  await page.keyboard.up("Enter");
  await page.waitForTimeout(400);
  expect(await holdState(page, "create")).toBe("completed");
  await evidenceShot(page, `j-${label}-07-create-persists.jpg`);
  await step(7, "Hold to Create persists after release");
  // 8–11 transition, quality change while the destination prepares, cancel, latest destination wins
  await go(page, "assets");
  await quality(page, "setPreference", "balanced");
  await go(page, "integrated"); // reverse before the commit
  await go(page, "assets"); // and again: the latest valid destination
  await waitScene(page, ASSETS, 60_000);
  await expect.poll(async () => (await renderSnapshot(page)).director.transition, { timeout: 20_000 }).toBeNull();
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant, { timeout: 30_000 }).toBe("balanced");
  await setPreference(page, "high");
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 30_000 }).toBe("applied");
  await evidenceShot(page, `j-${label}-11-latest-destination.jpg`);
  await step(11, "latest destination active with the latest tier and the HDR environment");
  // 12–14 Hold to Decode across a quality change
  await go(page, "integrated");
  await waitScene(page, COMPOSITION, 60_000);
  await press("decode");
  await quality(page, "setPreference", "balanced");
  await holdToFull(page, "decode");
  await quality(page, "setPreference", "high");
  expect(await holdState(page, "decode")).toBe("active");
  await page.keyboard.up("Enter");
  await expect.poll(() => holdState(page, "decode")).toBe("idle");
  expect(await lab(page, "hold-decode", "progress")).toBe(0);
  await step(14, "Hold to Decode is temporary; tier changes did not affect it");
  // 15+16 Hold to Transform, restoration and re-press
  for (let pass = 0; pass < 2; pass += 1) {
    await press("transform");
    await holdToFull(page, "transform");
    await page.keyboard.up("Enter");
    await expect.poll(() => holdState(page, "transform")).toBe("idle");
  }
  expect(await lab(page, "hold-transform", "completions")).toBe(2);
  await step(16, "Hold to Transform restores and can be pressed again");
  // 17 hybrid composition forward and backward, native scroll
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await lab(page, "composition", "forward");
  await expect.poll(() => lab(page, "composition", "value"), { timeout: 15_000 }).toBe(1);
  await lab(page, "composition", "reverse");
  await expect.poll(() => lab(page, "composition", "value"), { timeout: 15_000 }).toBeLessThan(0.55);
  await evidenceShot(page, `j-${label}-17-hybrid-composition.jpg`);
  await step(17, "hybrid composition forward and backward", { mode: await lab(page, "composition", "mode") });
  // 18+19 real context loss, readable fallback
  // The readability checks and the screenshot below can take longer than the 5 s restoration limit on a
  // loaded machine, after which the renderer correctly stays DOM-only. The diagnostics-only override
  // keeps the lost state inspectable; the limit itself is covered by recovery.spec and fallback.spec.
  await page.evaluate(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("restoreTimeoutMs", "60000");
    window.history.replaceState(window.history.state, "", url);
    window.__ZERO_TO_RENDERING__.loseContext();
  });
  await waitForRendererStatus(page, "context-lost");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  await expectReadableComposition(page);
  await evidenceShot(page, `j-${label}-19-context-loss-readable.jpg`);
  steps.push({ step: 19, name: "context lost: readable DOM composition" });
  // 20 restoration
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitScene(page, COMPOSITION, 60_000);
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await evidenceShot(page, `j-${label}-20-restored.jpg`);
  await step(20, "current scene restored on the same canvas and renderer");
  // 21+22 DOM-only route: cleanup
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await expect.poll(async () => (await renderSnapshot(page)).director.activeId).toBeNull();
  await expect.poll(async () => (await motionStats(page)).activeTimelines).toBe(0);
  const clean = await motionStats(page);
  expect(clean.scheduler.frameSubscribers).toBe(0);
  expect(await assets(page, "slots")).toEqual({});
  const cached = await assets(page, "snapshot");
  expect(cached.leases).toBe(0);
  expect(cached.queue).toMatchObject({ running: 0, waiting: 0 });
  await step(22, "DOM-only route: no scene, lease, timeline or hold clock left", { retainedUnused: cached.cache.retainedUnused });
  // 23 return: the cache is reused, nothing is downloaded again
  const downloads = requests.filter((path) => path.includes("/__diagnostics-assets/")).length;
  await page.goBack();
  await waitScene(page, COMPOSITION, 60_000);
  expect(requests.filter((path) => path.includes("/__diagnostics-assets/")).length).toBe(downloads);
  await step(23, "return: assets reused from the cache, no new download", { downloads });
  // 24 stable idle
  await expect.poll(async () => (await motionStats(page)).activeTimelines).toBe(0);
  await page.waitForTimeout(800);
  const idle = (await renderSnapshot(page)).counters.frames;
  await page.waitForTimeout(1500);
  expect((await renderSnapshot(page)).counters.frames).toBe(idle);
  await evidenceShot(page, `j-${label}-24-idle.jpg`);
  await step(24, "stable idle: no rendered frame in 1.5 s");
  const ledger = (await assets(page, "snapshot")).ledger;
  expect(ledger.disposalErrors).toBe(0);
  await writeEvidence(`02.6-journey-${label}.json`, { steps, ledger });
}

test("integrated journey, ordinary network", async ({ page }) => {
  await journey(page, { label: "normal" });
});

test("integrated journey, constrained network (EMULATED 400 KB/s, 80 ms)", async ({ page }) => {
  await journey(page, { label: "constrained", network: { bytesPerSecond: 400 * 1024, latency: 80 } });
});
