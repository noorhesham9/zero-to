import { test, expect } from "../fixtures.js";
import { evidenceShot, writeEvidence, waitForRendererStatus } from "../rendering/renderHelpers.js";
import { lab } from "../motion/motionHelpers.js";
import { expectReadableComposition } from "../motion/contrastHelpers.js";
import { allowAbortedFixtures, assets, entriesOf, gotoAssetLab, pixelDistance, quality, renderSnapshot, sample, sceneInfo, setPreference, waitScene } from "../assets/assetHelpers.js";

// Phase 02.5 — hardware-accelerated asset and quality smoke test (opt-in: ZT_HARDWARE_GPU=1,
// installed Google Chrome, headed, default GPU settings, no flags). Fails if WebGL reports a
// software renderer. Frame times are diagnostic observations, not cinematic performance claims.
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.setTimeout(240_000);
test.afterEach(({ guard }) => allowAbortedFixtures(guard));

const TIERS = ["ultra", "high", "balanced", "lite"];
const VARIANT = { ultra: "ultra", high: "high", balanced: "balanced", lite: "lite-poster" };

test("hardware GPU: GLB, glTF, KTX2, HDR, quality tiers, motion, holds, composition, context loss", async ({ page, browser }) => {
  const report = { browserVersion: browser.version(), steps: [] };
  const step = (name, data) => report.steps.push({ name, ...data });

  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  const first = await renderSnapshot(page);
  report.backend = first.backend;
  report.viewport = { ...page.viewportSize(), dpr: await page.evaluate(() => window.devicePixelRatio) };
  expect(first.backend.renderer).not.toMatch(/SwiftShader|software|llvmpipe|Basic Render/i);
  const identity = first.identity;
  const q0 = await quality(page, "snapshot");
  step("initial quality", { effectiveTier: q0.effectiveTier, reasons: q0.reasons, signals: q0.signals });
  expect(q0.signals.softwareRenderer).toBe(false);

  // Assets render on the hardware renderer.
  const ktx2 = (await entriesOf(page, "diag/pattern-ktx2"))[0];
  const cube = (await entriesOf(page, "diag/external-cube"))[0];
  step("assets", { ktx2: ktx2.facts, cube: cube.facts, scene: await sceneInfo(page) });
  expect(ktx2.facts.transcodedTo).not.toMatch(/RGBA8/);
  expect((await sample(page, 0.5, 0.5))[3]).toBeGreaterThan(200);
  expect((await sample(page, 0.297, 0.5))[3]).toBeGreaterThan(200);
  const tl = await sample(page, 0.66, 0.42);
  const bl = await sample(page, 0.66, 0.58);
  step("ktx2 pixels", { tl, bl });
  expect(tl[0]).toBeGreaterThan(tl[2]);
  expect(bl[2]).toBeGreaterThan(bl[0]);
  await evidenceShot(page, "26a-hardware-assets.jpg");

  // HDR environment: visible change on the metallic marker.
  await assets(page, "setEnvironment", "off");
  await setPreference(page, "high");
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("high");
  await expect.poll(async () => (await sceneInfo(page))?.environment).toBe("none");
  const points = [[0.28, 0.45], [0.3, 0.55], [0.31, 0.48]];
  const without = [];
  for (const point of points) without.push(await sample(page, ...point));
  await assets(page, "setEnvironment", "studio");
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 15_000 }).toBe("applied");
  const withEnvironment = [];
  for (const point of points) withEnvironment.push(await sample(page, ...point));
  const difference = withEnvironment.reduce((sum, pixel, index) => sum + pixelDistance(pixel, without[index]), 0) / points.length;
  step("hdr environment", { difference });
  expect(difference).toBeGreaterThan(30);
  await evidenceShot(page, "26b-hardware-hdr.jpg");

  // Quality tiers: actual drawing buffer, variants, identity; frame-time observation per tier
  // (continuous scene; real samples from the renderer's one frame loop).
  const tiers = {};
  for (const tier of TIERS) {
    await setPreference(page, tier);
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant, { timeout: 15_000 }).toBe(VARIANT[tier]);
    await page.waitForTimeout(3500);
    const snapshot = await renderSnapshot(page);
    const sampler = (await quality(page, "snapshot")).sampler;
    tiers[tier] = { canvas: snapshot.canvas, window: sampler.lastWindow };
    expect(snapshot.identity).toEqual(identity);
  }
  step("tiers", tiers);
  expect(tiers.ultra.canvas.width).toBeGreaterThan(tiers.lite.canvas.width);

  // Integrated: GSAP across a quality change, a hold across a quality change, composition aligned.
  await page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: "integrated", exact: true }).click();
  await waitScene(page, "diagnostic/asset-composition");
  await setPreference(page, "high");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await lab(page, "composition", "seek", 0);
  await lab(page, "composition", "forward");
  await page.waitForTimeout(600);
  const pBefore = await lab(page, "composition", "value");
  await setPreference(page, "ultra");
  const pAfter = await lab(page, "composition", "value");
  await expect.poll(() => lab(page, "composition", "value"), { timeout: 8000 }).toBe(1);
  step("gsap across quality change", { pBefore, pAfter });
  expect(pAfter).toBeGreaterThanOrEqual(pBefore);
  await lab(page, "composition", "seek", 0.42);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const pose = await lab(page, "composition", "pose");
  const host = await page.locator("#scene-host").boundingBox();
  const centre = await sample(page, pose.screen.x / host.width, pose.screen.y / host.height);
  const outside = await sample(page, (pose.screen.x + pose.screen.r + 6) / host.width, pose.screen.y / host.height);
  step("composition alignment", { pose: pose.screen, centreAlpha: centre[3], outsideAlpha: outside[3] });
  expect(centre[3]).toBe(255);
  expect(outside[3]).toBe(0);
  await evidenceShot(page, "26c-hardware-composition-aligned.jpg");

  const control = page.locator('[data-hold-card="decode"] .hold-control');
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => lab(page, "hold-decode", "state")).toBe("charging");
  await page.waitForTimeout(400);
  const holdBefore = await lab(page, "hold-decode", "progress");
  await setPreference(page, "balanced");
  expect(await lab(page, "hold-decode", "state")).toBe("charging");
  expect(await lab(page, "hold-decode", "progress")).toBeGreaterThanOrEqual(holdBefore);
  await expect.poll(() => lab(page, "hold-decode", "state"), { timeout: 5000 }).toBe("active");
  await page.mouse.up();
  await expect.poll(() => lab(page, "hold-decode", "state"), { timeout: 5000 }).toBe("idle");
  step("decode across quality change", { holdBefore });

  // Context loss with assets in use: readable fallback, restoration recovers the active assets.
  await setPreference(page, "high");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 15_000 }).toBe("applied");
  const generation = (await assets(page, "snapshot")).gpu.generation;
  expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext())).toBe(true);
  await waitForRendererStatus(page, "context-lost");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  const readable = await expectReadableComposition(page, "hardware context lost");
  await evidenceShot(page, "26d-hardware-context-loss.jpg");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 15_000 }).toBe("applied");
  const restored = await assets(page, "snapshot");
  expect(restored.gpu.generation).toBe(generation + 1);
  const restoredSnapshot = await renderSnapshot(page);
  expect(restoredSnapshot.identity.canvasId).toBe(identity.canvasId);
  step("context loss", { readable, generationBefore: generation, generationAfter: restored.gpu.generation, identityAfter: restoredSnapshot.identity });
  await evidenceShot(page, "26e-hardware-restored.jpg");

  // Repeated scene and quality changes: no unexplained accumulation (warmed reference).
  const measure = async () => {
    await setPreference(page, "lite");
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("lite-poster");
    await setPreference(page, "balanced");
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("balanced");
    await assets(page, "evictUnused");
    await page.waitForTimeout(400);
    const snapshot = await renderSnapshot(page);
    const asset = await assets(page, "snapshot");
    return { memory: snapshot.memory, programs: snapshot.programs, ledger: asset.ledger.live, entries: asset.cache.entries, leases: asset.leases };
  };
  const before = await measure();
  for (let index = 0; index < 12; index += 1) {
    await setPreference(page, TIERS[index % 4]);
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant, { timeout: 15_000 }).toBe(VARIANT[TIERS[index % 4]]);
  }
  const after = await measure();
  step("repeated quality changes", { before, after });
  expect(after).toEqual(before);
  await writeEvidence("hardware-assets.json", report);
});
