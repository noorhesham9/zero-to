import { test, expect } from "../fixtures.js";
import { writeEvidence } from "../rendering/renderHelpers.js";
import { allowAbortedFixtures, assets, gotoAssetLab, quality, renderSnapshot, setPreference } from "../assets/assetHelpers.js";

// Phase 02.6 — Gates A and B on the real GPU (opt-in: ZT_HARDWARE_GPU=1, installed Google Chrome,
// headed, default GPU settings, no flags). No synthetic samples anywhere in this file: the load is a
// real fragment workload and every tier change is the controller's own decision from measured frames.
// FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.

test.describe.configure({ mode: "serial" });
test.setTimeout(240_000);
test.afterEach(({ guard }) => allowAbortedFixtures(guard));

const tierOf = async (page) => (await quality(page, "snapshot")).effectiveTier;
const automatic = (snapshot) => snapshot.history.filter((change) => change.cause !== "signals" && change.cause !== "preference");

async function start(page, lab, scene) {
  await gotoAssetLab(page, lab, { scene });
  const first = await renderSnapshot(page);
  expect(first.backend.renderer).not.toMatch(/SwiftShader|software|llvmpipe|Basic Render/i);
  await expect.poll(async () => (await renderSnapshot(page)).cadenceProbe?.refreshMs ?? 0, { timeout: 15_000 }).toBeGreaterThan(0);
  const environment = {
    browser: await page.evaluate(() => navigator.userAgent),
    backend: first.backend,
    cadence: (await renderSnapshot(page)).cadenceProbe,
    viewport: page.viewportSize(),
  };
  return { identity: first.identity, environment };
}

test("Gate A: a real load steps the tier down; without it the engine recovers to Ultra by itself", async ({ page }) => {
  const { identity, environment } = await start(page, "quality", "diagnostic/assets");
  expect(await tierOf(page)).toBe("high"); // conservative start
  await assets(page, "setGpuLoad", 3000);
  await expect.poll(() => tierOf(page), { timeout: 30_000 }).toBe("balanced");
  await assets(page, "setGpuLoad", 0);
  await expect.poll(() => tierOf(page), { timeout: 60_000 }).toBe("high");
  await expect.poll(() => tierOf(page), { timeout: 60_000 }).toBe("ultra");
  await expect.poll(async () => (await quality(page, "snapshot")).trial, { timeout: 20_000 }).toBeNull();
  const end = await quality(page, "snapshot");
  expect(end.effectiveTier).toBe("ultra");
  expect(end.trialOutcomes.map((trial) => [trial.to, trial.outcome])).toEqual([["high", "confirmed"], ["ultra", "confirmed"]]);
  expect(end.history.some((change) => /synthetic/.test(change.cause))).toBe(false);
  expect((await renderSnapshot(page)).identity).toEqual(identity);
  await writeEvidence("02.6-hardware-gate-a-recovery.json", { environment, history: end.history, trialOutcomes: end.trialOutcomes });
});

test("Gate A: a tier the GPU cannot hold is tried, rolled back and finally locked (no oscillation)", async ({ page }) => {
  const { environment } = await start(page, "quality", "diagnostic/assets");
  const refresh = environment.cadence.refreshMs;
  // Calibrate with fixed tiers: High keeps the display cadence, Ultra misses it.
  const p90 = async (tier) => {
    await setPreference(page, tier);
    await page.waitForTimeout(2500);
    return (await quality(page, "snapshot")).sampler.lastWindow.p90;
  };
  const calibration = [];
  let load = 0;
  for (let iterations = 600; iterations <= 2400; iterations += 100) {
    await assets(page, "setGpuLoad", iterations);
    const ultra = await p90("ultra");
    if (ultra <= 21.5) continue;
    const high = await p90("high");
    calibration.push({ iterations, high, ultra });
    if (high <= refresh * 1.15) load = iterations;
    break;
  }
  test.skip(load === 0, "no load separates High from Ultra on this GPU and display");
  await setPreference(page, "auto");
  await expect.poll(async () => (await quality(page, "snapshot")).lockedTiers, { timeout: 120_000, intervals: [500] }).toContain("ultra");
  const locked = await quality(page, "snapshot");
  expect(locked.trialOutcomes.filter((trial) => trial.to === "ultra").map((trial) => trial.outcome)).toEqual(["rolled-back", "rolled-back"]);
  // Locked: no further attempt although High keeps its cadence.
  const changes = locked.history.length;
  await page.waitForTimeout(25_000);
  const after = await quality(page, "snapshot");
  expect(after.history.length).toBe(changes);
  expect(after.effectiveTier).toBe("high");
  await writeEvidence("02.6-hardware-gate-a-rollback-lock.json", { environment, calibration, load, history: after.history, trialOutcomes: after.trialOutcomes, lockedTiers: after.lockedTiers });
});

test("Gate B: demand-rendered motion runs on every display frame and a real slow load is detected from it", async ({ page }) => {
  const { environment, identity } = await start(page, "integrated", "diagnostic/asset-composition");
  const loop = () =>
    page.evaluate(() => {
      const composition = window.__ZERO_TO_MOTION__.labs.composition;
      composition.forward();
      window.__turn = setInterval(() => {
        if (composition.value() >= 0.999) composition.reverse();
        else if (composition.value() <= 0.001) composition.forward();
      }, 16);
    });
  await loop();
  await page.waitForTimeout(500);
  // Full rate: one rendered frame per display frame (Phase 02.6 half-rate correction).
  const rate = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const frames = () => window.__ZERO_TO_RENDERING__.snapshot().counters.frames;
        const first = frames();
        let ticks = 0;
        const tick = () => (++ticks < 240 ? requestAnimationFrame(tick) : resolve({ displayFrames: ticks, renderedFrames: frames() - first }));
        requestAnimationFrame(tick);
      }),
  );
  expect(rate.renderedFrames).toBeGreaterThan(rate.displayFrames * 0.93);
  await assets(page, "setGpuLoad", 4000);
  await expect.poll(async () => automatic(await quality(page, "snapshot")).find((change) => change.from === "high" || change.from === "ultra")?.to ?? null, { timeout: 45_000 }).not.toBeNull();
  const slow = await quality(page, "snapshot");
  const change = automatic(slow).find((item) => /sustained frame time|rolled back/.test(item.cause));
  expect(change.cause).toMatch(/active-demand/);
  await assets(page, "setGpuLoad", 0);
  await page.evaluate(() => clearInterval(window.__turn));
  // Motion to idle: the renderer goes back to zero frames.
  await expect.poll(async () => (await page.evaluate(() => window.__ZERO_TO_MOTION__.stats())).activeTimelines, { timeout: 15_000 }).toBe(0);
  await page.waitForTimeout(500);
  const idle = (await renderSnapshot(page)).counters.frames;
  await page.waitForTimeout(1500);
  expect((await renderSnapshot(page)).counters.frames).toBe(idle);
  expect((await renderSnapshot(page)).identity).toEqual(identity);
  await writeEvidence("02.6-hardware-gate-b.json", { environment, rate, change, history: slow.history });
});
