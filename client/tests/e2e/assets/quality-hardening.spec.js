import { test, expect } from "../fixtures.js";
import { writeEvidence } from "../rendering/renderHelpers.js";
import { allowAbortedFixtures, assets, gotoAssetLab, quality, renderSnapshot, setPreference, waitScene } from "./assetHelpers.js";

// Phase 02.6 — Gates A and B in the diagnostics build (headless Chromium, SwiftShader: functional
// verification; the real automatic UPGRADE is verified on hardware in hardware-quality.smoke.js).
// FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.

test.afterEach(({ guard }) => allowAbortedFixtures(guard));

test("a REAL GPU load: no downgrade while the demand scene is idle, a downgrade measured from active demand motion", async ({ page }) => {
  test.setTimeout(120_000);
  await gotoAssetLab(page, "integrated", { scene: "diagnostic/asset-composition" });
  await expect.poll(async () => (await renderSnapshot(page)).frameloop).toBe("demand");
  const start = await quality(page, "snapshot");
  expect(start).toMatchObject({ preference: "auto", effectiveTier: "balanced" }); // software cap
  await assets(page, "setGpuLoad", 900);
  // Idle with the load present: frames are rare, none is a sample, so the controller sees nothing.
  await page.waitForTimeout(4000);
  const idle = await quality(page, "snapshot");
  expect(idle.history.filter((change) => change.cause !== "signals")).toEqual([]);
  expect((await renderSnapshot(page)).sampler.acceptedBySource["active-demand"]).toBe(0);
  // Now animate without pauses: the page itself turns the motion around at each end (a reversal
  // driven from the test process would leave idle gaps on a busy machine).
  await page.evaluate(() => {
    const composition = window.__ZERO_TO_MOTION__.labs.composition;
    composition.forward();
    window.__turn = setInterval(() => {
      if (composition.value() >= 0.999) composition.reverse();
      else if (composition.value() <= 0.001) composition.forward();
    }, 16);
  });
  await expect
    .poll(async () => (await quality(page, "snapshot")).history.filter((change) => change.cause !== "signals").length, { timeout: 80_000, intervals: [500] })
    .toBeGreaterThan(0);
  await page.evaluate(() => clearInterval(window.__turn));
  const after = await quality(page, "snapshot");
  const change = after.history.find((item) => item.cause !== "signals");
  expect(change).toMatchObject({ from: "balanced", to: "lite" });
  expect(change.cause).toMatch(/sustained frame time p90 .* \(active-demand\)/);
  expect(change.cause).not.toMatch(/synthetic/);
  const snapshot = await renderSnapshot(page);
  expect(snapshot.sampler.acceptedBySource["active-demand"]).toBeGreaterThan(0);
  expect(snapshot.identity).toEqual((await renderSnapshot(page)).identity);
  await assets(page, "setGpuLoad", 0);
  await writeEvidence("02.6-gate-b-active-demand-downgrade.json", { change, sampler: snapshot.sampler, counters: { activeDemandFrames: snapshot.counters.activeDemandFrames, demandKeepAlives: snapshot.counters.demandKeepAlives } });
});

test("software renderer: refresh-aware headroom never trials above the Balanced cap", async ({ page }) => {
  test.setTimeout(60_000);
  await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
  await page.waitForTimeout(20_000); // continuous rendering, light load, well inside the cadence
  const snapshot = await quality(page, "snapshot");
  // Never above the cap: a loaded test machine may legitimately step down to Lite (and back up to
  // Balanced through a trial), but High and Ultra are never applied or trialled.
  expect(["balanced", "lite"]).toContain(snapshot.effectiveTier);
  expect(snapshot.history.filter((change) => change.to === "high" || change.to === "ultra")).toEqual([]);
  expect(snapshot.trialOutcomes.filter((trial) => trial.to !== "balanced")).toEqual([]);
  expect(snapshot.reasons.join(" ")).toMatch(/software renderer/);
  expect(snapshot.sampler.cadenceMs).toBeGreaterThan(0); // the probe ran
  expect(snapshot.lastWindow.refreshMs).toBeGreaterThan(0);
});

test("Gate D: disposing cached assets after context restorations deletes nothing from a dead context", async ({ page }) => {
  test.setTimeout(60_000);
  const invalid = [];
  page.on("console", (message) => {
    if (/INVALID_OPERATION/.test(message.text())) invalid.push(message.text());
  });
  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  await setPreference(page, "high");
  const before = await renderSnapshot(page);
  for (let cycle = 0; cycle < 3; cycle += 1) {
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
    await expect.poll(async () => (await renderSnapshot(page)).renderer.status).toBe("context-lost");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitScene(page, "diagnostic/assets");
    await expect.poll(async () => (await assets(page, "scene"))?.markerVariant).toBe("high");
  }
  // Really dispose assets that were uploaded to all three earlier contexts.
  await setPreference(page, "balanced");
  await expect.poll(async () => (await assets(page, "scene"))?.markerVariant).toBe("balanced");
  await page.getByRole("link", { name: "dom", exact: true }).click();
  await expect.poll(async () => (await renderSnapshot(page)).director.activeId).toBeNull();
  await assets(page, "evictUnused");
  await expect.poll(async () => (await assets(page, "snapshot")).entries.length).toBe(0);
  await page.waitForTimeout(300); // driver messages arrive asynchronously
  expect(invalid).toEqual([]);
  expect((await renderSnapshot(page)).identity).toEqual(before.identity);
  const ledger = (await assets(page, "snapshot")).ledger;
  expect(ledger.disposalErrors).toBe(0);
  expect(ledger.kinds.geometry.live).toBe(0);
  expect(ledger.kinds.texture.live).toBe(0);
});

for (const { name, blockMs, load } of [
  { name: "about 1 fps on the GPU", load: 4000 },
  { name: "about 0.5 fps on the main thread", blockMs: 2000 },
]) {
  test(`extremely slow rendering lowers the tier: ${name}`, async ({ page }) => {
    test.setTimeout(120_000);
    await gotoAssetLab(page, "quality", { scene: "diagnostic/assets" });
    expect((await quality(page, "snapshot")).effectiveTier).toBe("balanced");
    if (load) await assets(page, "setGpuLoad", load);
    else {
      // Every display frame really takes this long (no synthetic samples).
      await page.evaluate((ms) => {
        const tick = () => {
          const end = performance.now() + ms;
          while (performance.now() < end);
          window.__block = requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, blockMs);
    }
    await expect.poll(async () => (await quality(page, "snapshot")).effectiveTier, { timeout: 60_000, intervals: [1000] }).toBe("lite");
    const { history } = await quality(page, "snapshot");
    const change = history.find((item) => item.to === "lite");
    expect(change.cause).toMatch(/sustained frame time p90 \d+/);
    expect(Number(change.cause.match(/p90 (\d+)/)[1])).toBeGreaterThan(blockMs ? 1900 : 500);
    expect((await renderSnapshot(page)).identity).toEqual({ canvasId: 1, rendererId: 1, contextId: 1 });
    await writeEvidence(`02.6-extreme-slowness-${load ? "gpu" : "main-thread"}.json`, { change, sampler: (await quality(page, "snapshot")).sampler });
  });
}
