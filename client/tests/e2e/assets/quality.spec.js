import { test, expect } from "../fixtures.js";
import { evidenceShot, writeEvidence } from "../rendering/renderHelpers.js";
import { allowAbortedFixtures, allowFailures, assets, gotoAssetLab, quality, recordRequests, renderSnapshot, sceneInfo, setPreference } from "./assetHelpers.js";

// Phase 02.5 — Adaptive Quality Engine in a real browser (diagnostics build, SwiftShader).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.afterEach(({ guard }) => allowAbortedFixtures(guard));

const TIERS = [
  { tier: "ultra", ratio: 1, variant: "ultra", triangles: 5120, kind: "model" },
  { tier: "high", ratio: 0.85, variant: "high", triangles: 1280, kind: "model" },
  { tier: "balanced", ratio: 0.65, variant: "balanced", triangles: 320, kind: "model" },
  { tier: "lite", ratio: 0.5, variant: "lite-poster", triangles: null, kind: "poster" },
];

test("the four tiers change the actual drawing buffer and the asset variant without recreating the renderer", async ({ page }) => {
  test.setTimeout(60_000); // five tier changes with variant loads and screenshots
  await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
  const start = await renderSnapshot(page);
  const identity = start.identity;
  const observed = [];
  for (const expected of TIERS) {
    await setPreference(page, expected.tier);
    await expect.poll(async () => (await renderSnapshot(page)).canvas.dpr).toBe(expected.ratio);
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant, { timeout: 15_000 }).toBe(expected.variant);
    const snapshot = await renderSnapshot(page);
    const info = await sceneInfo(page);
    expect(snapshot.identity).toEqual(identity);
    expect(Math.abs(snapshot.canvas.width - snapshot.canvas.cssWidth * expected.ratio)).toBeLessThanOrEqual(1); // three.js floors
    expect(info.markerKind).toBe(expected.kind);
    expect(info.markerTriangles).toBe(expected.triangles);
    // Atomic swap: once the new variant is committed only one marker lease remains.
    await expect.poll(async () => (await assets(page, "snapshot")).entries.filter((item) => item.id === "diag/marker" && item.refs > 0).length).toBe(1);
    const q = await quality(page, "snapshot");
    expect(q).toMatchObject({ preference: expected.tier, effectiveTier: expected.tier, mode: "manual" });
    await expect(page.getByTestId("quality-effective")).toHaveText(expected.tier);
    observed.push({ tier: expected.tier, canvas: snapshot.canvas, variant: info.markerVariant, triangles: info.markerTriangles, identity: snapshot.identity });
    await evidenceShot(page, `${11 + TIERS.indexOf(expected)}-quality-${expected.tier}.jpg`);
  }
  // Return from Lite.
  await setPreference(page, "high");
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("high");
  const end = await renderSnapshot(page);
  expect(end.identity).toEqual(identity);
  expect(end.renderer.status).toBe("ready");
  expect(end.counters.qualityApplications).toBeGreaterThanOrEqual(5);
  await writeEvidence("quality-tiers.json", { observed, identity, qualityApplications: end.counters.qualityApplications });
});

test("sustained REAL slow frames downgrade automatically and cooldown prevents a cascade", async ({ page }) => {
  test.setTimeout(90_000);
  await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
  const initial = await quality(page, "snapshot");
  expect(initial).toMatchObject({ preference: "auto", effectiveTier: "balanced" });
  // A fragment-heavy diagnostic plane makes real frames slow on the software renderer.
  await assets(page, "setGpuLoad", 900);
  await expect.poll(async () => (await quality(page, "snapshot")).effectiveTier, { timeout: 30_000, intervals: [500] }).toBe("lite");
  const downgraded = await quality(page, "snapshot");
  // Frames stay slow, so a later render-scale step inside Lite may already follow the tier change.
  const change = downgraded.history.find((item) => item.to === "lite");
  expect(change).toMatchObject({ from: "balanced", to: "lite" });
  expect(change.cause).toMatch(/sustained frame time p90/);
  expect(change.cause).not.toMatch(/synthetic/);
  expect(downgraded.cooldownUntil).toBeGreaterThan(change.at);
  // The drawing buffer follows the applied scale: 0.5 for Lite, less after a step inside Lite.
  await expect.poll(async () => (await renderSnapshot(page)).canvas.dpr - (await quality(page, "snapshot")).renderScale).toBeCloseTo(0, 5);
  expect((await renderSnapshot(page)).canvas.dpr).toBeLessThanOrEqual(0.5);
  await evidenceShot(page, "16a-real-downgrade-to-lite.jpg");
  // While the cooldown runs no further change happens even though frames stay slow. (Checked
  // against the recorded times, not against how long this test took to look.)
  await page.waitForTimeout(Math.max(0, downgraded.cooldownUntil - change.at) + 500);
  const afterCooldownWindow = await quality(page, "snapshot");
  const cooldownMs = downgraded.cooldownUntil - downgraded.history.at(-1).at;
  expect(cooldownMs).toBeCloseTo(4000, -2); // 4 s; the two times are read one after the other
  const changes = afterCooldownWindow.history.filter((item) => item.at >= change.at);
  for (let index = 1; index < changes.length; index += 1) expect(changes[index].at - changes[index - 1].at).toBeGreaterThanOrEqual(cooldownMs - 1);
  await assets(page, "setGpuLoad", 0);
  await writeEvidence("quality-real-downgrade.json", { initial: { effectiveTier: initial.effectiveTier }, history: afterCooldownWindow.history, sampler: afterCooldownWindow.sampler });
});

test("hysteresis, cautious recovery and oscillation lock (labelled SYNTHETIC samples)", async ({ page }) => {
  test.setTimeout(180_000);
  await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
  await quality(page, "setSyntheticOnly", true);
  // The synthetic stream follows real time (fill): the controller's sustain and cooldown timers
  // are real time, so the samples must cover it without gaps even when the test machine is busy.
  const feed = async (intervalMs, ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      await page.waitForTimeout(200);
      await quality(page, "fill", intervalMs);
    }
  };
  // Keep feeding until the expected tier appears (a busy machine may need longer than the
  // controller's minimum); returns the elapsed feeding time.
  const feedUntil = async (intervalMs, tier, timeoutMs) => {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      await feed(intervalMs, 500);
      if ((await quality(page, "snapshot")).effectiveTier === tier) return Date.now() - started;
    }
    throw new Error(`effective tier did not become ${tier} within ${timeoutMs} ms of ${intervalMs} ms samples`);
  };
  await feedUntil(45, "lite", 20_000); // slow (p90 45 ms > 38.3 ms), sustained → balanced to lite
  await feed(16, 5000); // fast, but recovery needs a long sustained period
  expect((await quality(page, "snapshot")).effectiveTier).toBe("lite");
  // Recovery from Lite to Balanced needs 8 s × 2 (one earlier downgrade) of good samples.
  const recoveryMs = await feedUntil(16, "balanced", 35_000);
  expect(5000 + recoveryMs).toBeGreaterThanOrEqual(16_000);
  await evidenceShot(page, "16b-cautious-recovery.jpg");
  await feedUntil(45, "lite", 20_000); // second downgrade from balanced → balanced is locked
  const locked = await quality(page, "snapshot");
  expect(locked.effectiveTier).toBe("lite");
  expect(locked.lockedTiers).toContain("balanced");
  await feed(16, 20_000);
  const final = await quality(page, "snapshot");
  expect(final.effectiveTier).toBe("lite"); // no oscillation
  // Every frame-based change came from the labelled synthetic samples (the start-up software-
  // renderer cap is a "signals" change).
  const frameBased = final.history.filter((item) => item.cause !== "signals");
  expect(frameBased.every((item) => /synthetic/.test(item.cause))).toBe(true);
  // Tier changes: down, up (cautiously), down again, then locked. Other entries are Lite's
  // adaptive render-scale steps (same tier, different scale).
  const tierChanges = frameBased.filter((item) => item.from !== item.to).map((item) => `${item.from}→${item.to}`);
  expect(tierChanges).toEqual(["balanced→lite", "lite→balanced", "balanced→lite"]);
  test.info().annotations.push({ type: "history", description: JSON.stringify(frameBased) });
  await quality(page, "setSyntheticOnly", false);
  await writeEvidence("quality-hysteresis-synthetic.json", { history: final.history, lockedTiers: final.lockedTiers });
});

test("demand-rendered idle scenes are never sampled as slow frames", async ({ page }) => {
  await gotoAssetLab(page, "integrated", { scene: "diagnostic/asset-composition" });
  await expect.poll(async () => (await renderSnapshot(page)).frameloop).toBe("demand");
  const before = (await quality(page, "snapshot")).sampler;
  await page.waitForTimeout(3000);
  const after = await quality(page, "snapshot");
  expect(after.sampler.frames).toBe(before.frames);
  // Only the software-renderer cap applied at start-up (cause "signals"); no frame-based change.
  expect(after.history.filter((item) => item.cause !== "signals")).toEqual([]);
  expect(after.effectiveTier).toBe("balanced");
});

test("manual preference persists across reloads and recovers from an invalid stored value", async ({ page, guard }) => {
  await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
  await page.getByTestId("quality-ultra").check();
  await expect(page.getByTestId("quality-effective")).toHaveText("ultra");
  expect(await page.evaluate(() => localStorage.getItem("zero-to.experience.quality.v1"))).toBe("ultra");
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_QUALITY__))).toBe(true);
  expect(await quality(page, "snapshot")).toMatchObject({ preference: "ultra", effectiveTier: "ultra", preferenceState: { persistence: "stored" } });
  await expect(page.getByTestId("quality-ultra")).toBeChecked();
  // Keyboard operation of the native radio group.
  await page.getByTestId("quality-ultra").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("quality-high")).toBeChecked();
  await expect(page.getByTestId("quality-requested")).toHaveText("high");
  await page.evaluate(() => localStorage.setItem("zero-to.experience.quality.v1", "cinematic-max"));
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_QUALITY__))).toBe(true);
  expect(await quality(page, "snapshot")).toMatchObject({ preference: "auto", preferenceState: { recoveredFromInvalid: true } });
  expect(await page.evaluate(() => localStorage.getItem("zero-to.experience.quality.v1"))).toBeNull();
  // A reload cancels script chunks still in flight from the previous document.
  allowFailures(guard, (item) => item.endsWith("net::ERR_ABORTED") && /\/assets\/[^/]+\.js /.test(item));
});

test.describe("Save-Data (EMULATED: navigator.connection overridden by an init script)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const connection = new EventTarget();
      Object.assign(connection, { saveData: true, effectiveType: "4g" });
      Object.defineProperty(Navigator.prototype, "connection", { configurable: true, get: () => connection });
    });
  });

  test("caps automatic quality at Lite, defers the optional environment and keeps required assets", async ({ page }) => {
    const requests = recordRequests(page);
    await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
    const q = await quality(page, "snapshot");
    expect(q).toMatchObject({ effectiveTier: "lite", dataSaver: true });
    expect(q.reasons.join(" ")).toMatch(/Save-Data/i);
    await expect.poll(async () => (await sceneInfo(page))?.environment).toBe("deferred-save-data");
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("lite-poster");
    expect(requests.filter((path) => path.endsWith(".hdr"))).toEqual([]);
    expect(requests.filter((path) => path.endsWith("marker-ultra.glb") || path.endsWith("marker-high.glb"))).toEqual([]);
    await evidenceShot(page, "22-save-data-lite.jpg");
    // A manual choice overrides the automatic cap, but optional downloads stay deferred.
    await setPreference(page, "high");
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("high");
    expect((await sceneInfo(page)).environment).toBe("deferred-save-data");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("keeps the quality tier and the readable composition; only motion is reduced", async ({ page }) => {
    await gotoAssetLab(page, "integrated", { scene: "diagnostic/asset-composition" });
    const q = await quality(page, "snapshot");
    expect(q).toMatchObject({ reducedMotion: true, effectiveTier: "balanced" });
    await expect(page.locator(".hc-section")).toHaveAttribute("data-composition-mode", "reduced-motion");
    await expect(page.locator(".hc-headline")).toBeVisible();
    await evidenceShot(page, "17b-reduced-motion-quality.jpg");
  });
});
