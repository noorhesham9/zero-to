import { test, expect } from "../fixtures.js";
import { writeEvidence } from "../rendering/renderHelpers.js";
import { lab } from "../motion/motionHelpers.js";
import { allowAbortedFixtures, assets, entry, gotoAssetLab, quality, recordRequests, renderSnapshot, sceneInfo, setPreference, throttle, waitScene } from "./assetHelpers.js";

// Phase 02.5 — repeated-operation stress (§45 workloads) with comparable WARMED reference states:
// one pass of every operation runs before the baseline, so first-use caches (shader programs, the
// PMREM generator, the KTX2 worker pool) are already in both measurements. Unused cache entries are
// evicted at both reference points; everything else must return to the same counts.
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.afterEach(({ guard }) => allowAbortedFixtures(guard));

// Phase 02.6: ZT_STRESS=full runs the expanded matrix (§22 targets); the default counts are unchanged.
const FULL = process.env.ZT_STRESS === "full";
const N = FULL
  ? { replacementPairs: 50, quality: 100, acquire: 200, shared: 50, superseded: 50, eviction: 50, hold: 30, composition: 50, routes: 30 }
  : { replacementPairs: 15, quality: 40, acquire: 50, shared: 20, superseded: 20, eviction: 20, hold: 10, composition: 20, routes: 6 };
test.describe.configure({ timeout: FULL ? 1_800_000 : 600_000 });

const TIERS = ["ultra", "high", "balanced", "lite"];
const VARIANT = { ultra: "ultra", high: "high", balanced: "balanced", lite: "lite-poster" };

async function settle(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForTimeout(300);
}

async function measure(page, label) {
  // three.js caches one shader program per material VARIANT (e.g. with and without
  // scene.environment) until the material is disposed. Recreating the marker instance (Lite and
  // back) at both reference points makes that per-material cache identical before and after.
  await cycleTier(page, "lite");
  await cycleTier(page, "balanced");
  await assets(page, "releaseAll");
  await assets(page, "evictUnused");
  await settle(page);
  const rendering = await renderSnapshot(page);
  const asset = await assets(page, "snapshot");
  const q = await quality(page, "snapshot");
  const motion = await page.evaluate(() => window.__ZERO_TO_MOTION__.stats());
  return {
    label,
    identity: rendering.identity,
    rendererMemory: rendering.memory,
    programs: rendering.programs,
    programKeys: rendering.programKeys,
    ledgerLive: asset.ledger.live,
    repeatedDisposals: asset.ledger.repeatedDisposals,
    discardedRequests: (await page.evaluate(() => window.__ZERO_TO_RENDERING__.events())).filter((event) => event.type === "discard-late").length,
    cacheEntries: asset.cache.entries,
    leases: asset.leases,
    modelInstancesLive: asset.instances.live,
    queue: { running: asset.queue.running, waiting: asset.queue.waiting },
    gpuServices: asset.gpu.services,
    qualityListeners: q.listeners,
    activeTimelines: motion.activeTimelines,
    scrollTriggers: motion.scrollTriggers,
    counters: asset.counters,
  };
}

function expectSameState(before, after) {
  expect(after.identity, "renderer, canvas and context identity").toEqual(before.identity);
  expect(after.ledgerLive, "owned GPU objects (resource ledger)").toEqual(before.ledgerLive);
  // A cancelled scene request closes its scope twice by design (cancel, late settlement); the second
  // call is ignored and counted. Every other repeated disposal would be a defect.
  expect(after.repeatedDisposals - before.repeatedDisposals).toBeLessThanOrEqual(Math.max(0, after.discardedRequests - before.discardedRequests));
  expect(after.cacheEntries).toBe(before.cacheEntries);
  expect(after.leases).toBe(before.leases);
  expect(after.modelInstancesLive).toBe(before.modelInstancesLive);
  expect(after.queue).toEqual({ running: 0, waiting: 0 });
  expect(after.rendererMemory, "renderer geometries and textures").toEqual(before.rendererMemory);
  expect(after.programs, `shader programs ${JSON.stringify({ before: before.programKeys, after: after.programKeys })}`).toBe(before.programs);
  expect(after.qualityListeners).toBe(before.qualityListeners);
  expect(after.activeTimelines).toBe(before.activeTimelines);
  expect(after.scrollTriggers).toBe(before.scrollTriggers);
}

async function cycleTier(page, tier) {
  await setPreference(page, tier);
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant, { timeout: 15_000 }).toBe(VARIANT[tier]);
  await expect.poll(async () => (await assets(page, "snapshot")).entries.filter((item) => item.id === "diag/marker" && item.refs > 0).length).toBe(1);
}

async function acquireReady(page, id, options = {}) {
  const key = await assets(page, "acquire", id, { consumer: "stress", ...options });
  const result = await assets(page, "ready", key);
  expect(result.ok, `${id} ready`).toBe(true);
  return key;
}

test("asset and quality stress on the assets scene: replacements, tiers, leases, cancellation, eviction", async ({ page }) => {
  const requests = recordRequests(page);
  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  const nav = (slug) => page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: slug, exact: true }).click();
  const results = {};

  // Warm-up: one pass of every operation.
  for (const tier of TIERS) await cycleTier(page, tier);
  await setPreference(page, "balanced");
  await nav("integrated");
  await waitScene(page, "diagnostic/asset-composition");
  await nav("assets");
  await waitScene(page, "diagnostic/assets");
  await assets(page, "release", await acquireReady(page, "diag/webp-sample"));
  await cycleTier(page, "balanced");
  const before = await measure(page, "warmed reference (assets scene, Balanced)");

  // Scene replacements involving loaded assets (real route navigation).
  for (let index = 0; index < N.replacementPairs; index += 1) {
    await nav("integrated");
    await waitScene(page, "diagnostic/asset-composition");
    await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
    await nav("assets");
    await waitScene(page, "diagnostic/assets");
    await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  }
  results.sceneReplacements = N.replacementPairs * 2;

  // Quality-tier changes (each waits for the committed variant swap).
  for (let index = 0; index < N.quality; index += 1) await cycleTier(page, TIERS[index % 4]);
  await cycleTier(page, "balanced");
  results.qualityChanges = N.quality;

  // Acquire/release cycles over five assets (fresh, cached and shared-with-scene entries).
  const cycleIds = ["diag/webp-sample", "diag/poster-image", "diag/pattern-png", "diag/external-cube", "diag/studio-hdr"];
  for (let index = 0; index < N.acquire; index += 1) {
    const key = await acquireReady(page, cycleIds[index % cycleIds.length], { tier: "high" });
    await assets(page, "release", key);
  }
  results.acquireRelease = N.acquire;

  // Throttled network: in-flight transfers to cancel. The Ultra marker left in the cache by the
  // tier cycles is evicted first, so every cycle below starts a real transfer.
  await assets(page, "evictUnused", "diag/marker");
  expect(await entry(page, "diag/marker@1#ultra")).toBeNull();
  // 8 KB/s: each 114 KB transfer needs ≈ 14 s, far longer than one cycle, so every cycle cancels
  // a transfer that is really in flight (at 64 KB/s a slow machine could let one finish).
  const cdp = await throttle(page, 8 * 1024);
  const countersBeforeCancel = (await assets(page, "snapshot")).counters;
  // Shared-consumer cancellation cycles: one consumer leaves (the transfer survives), the
  // second leaves (the transfer is aborted and the entry removed).
  for (let index = 0; index < N.shared; index += 1) {
    const a = await assets(page, "acquire", "diag/marker", { consumer: "stress:a", tier: "ultra" });
    const b = await assets(page, "acquire", "diag/marker", { consumer: "stress:b", tier: "ultra" });
    await assets(page, "release", a);
    expect((await entry(page, "diag/marker@1#ultra"))?.refs).toBe(1);
    await assets(page, "release", b);
    expect(await entry(page, "diag/marker@1#ultra")).toBeNull();
  }
  const afterShared = (await assets(page, "snapshot")).counters;
  results.sharedCancellation = { cycles: N.shared, cancelledTransfers: afterShared.cancelledTransfers - countersBeforeCancel.cancelledTransfers, cancelledQueued: afterShared.cancelledQueued - countersBeforeCancel.cancelledQueued };
  expect(results.sharedCancellation.cancelledTransfers + results.sharedCancellation.cancelledQueued).toBe(N.shared);

  // Cancelled variant preparations: Ultra requested, superseded by Balanced before it arrives.
  const slotBefore = (await assets(page, "slots"))["diagnostic/assets"];
  for (let index = 0; index < N.superseded; index += 1) {
    await quality(page, "setPreference", "ultra");
    await expect.poll(async () => (await assets(page, "slots"))["diagnostic/assets"].requests).toBe(slotBefore.requests + index + 1); // back to the current tier is not a new request
    await quality(page, "setPreference", "balanced");
    await expect.poll(async () => (await assets(page, "slots"))["diagnostic/assets"].superseded).toBe(slotBefore.superseded + index + 1);
    expect((await sceneInfo(page)).markerVariant).toBe("balanced");
  }
  await expect.poll(async () => await entry(page, "diag/marker@1#ultra")).toBeNull();
  const slotAfter = (await assets(page, "slots"))["diagnostic/assets"];
  results.cancelledVariantPreparations = { superseded: slotAfter.superseded - slotBefore.superseded, swaps: slotAfter.swaps - slotBefore.swaps, maxCoexisting: slotAfter.maxCoexisting };
  expect(results.cancelledVariantPreparations.superseded).toBe(N.superseded);
  expect(results.cancelledVariantPreparations.swaps).toBe(0); // no obsolete variant was ever shown
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  // Cache eviction/reload cycles: each reload is a real new request.
  const posterRequests = () => requests.filter((path) => path.endsWith("marker-poster.png")).length;
  await assets(page, "evictUnused", "diag/poster-image"); // retained by the acquire/release cycles
  const posterBefore = posterRequests();
  for (let index = 0; index < N.eviction; index += 1) {
    await assets(page, "release", await acquireReady(page, "diag/poster-image"));
    expect(await assets(page, "evictUnused", "diag/poster-image")).toBeGreaterThanOrEqual(1);
  }
  results.evictionReload = { cycles: N.eviction, requests: posterRequests() - posterBefore };
  expect(results.evictionReload.requests).toBe(N.eviction);

  const after = await measure(page, "after stress (assets scene, Balanced)");
  await writeEvidence("stress-assets.json", { results, before, after });
  expectSameState(before, after);
});

test("hold and composition stress with quality changes (integrated scene)", async ({ page }) => {
  await gotoAssetLab(page, "integrated?holdMs=2400", { scene: "diagnostic/asset-composition" });
  await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  const state = (mode) => lab(page, `hold-${mode}`, "state");
  const results = { holds: {} };
  async function holdCycle(mode, tiers) {
    const control = page.locator(`[data-hold-card="${mode}"] .hold-control`);
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(() => state(mode)).toBe("charging");
    for (const tier of tiers) await quality(page, "setPreference", tier);
    await expect.poll(() => state(mode), { timeout: 20_000 }).toMatch(/completed|active/);
    await page.mouse.up();
    if (mode === "create") {
      await page.waitForTimeout(150);
      expect(await state(mode)).toBe("completed");
      await lab(page, "hold-create", "reset");
      await expect.poll(() => state(mode)).toBe("idle");
    } else {
      await expect.poll(() => state(mode), { timeout: 5000 }).toBe("idle");
    }
  }
  // Warm-up.
  for (const mode of ["create", "decode", "transform"]) await holdCycle(mode, ["ultra", "lite"]);
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  for (const tier of TIERS) await cycleTier(page, tier);
  await cycleTier(page, "balanced");
  const listeners = async () => ({ create: await lab(page, "hold-create", "progressListeners"), decode: await lab(page, "hold-decode", "progressListeners"), transform: await lab(page, "hold-transform", "progressListeners") });
  const before = { ...(await measure(page, "warmed reference (integrated, Balanced)")), holdListeners: await listeners() };

  for (const mode of ["create", "decode", "transform"]) {
    const completionsBefore = await lab(page, `hold-${mode}`, "completions");
    for (let index = 0; index < N.hold; index += 1) await holdCycle(mode, [TIERS[index % 4], TIERS[(index + 1) % 4]]);
    results.holds[mode] = { cycles: N.hold, completions: (await lab(page, `hold-${mode}`, "completions")) - completionsBefore, lastCancelReason: await lab(page, `hold-${mode}`, "lastCancelReason") };
    expect(results.holds[mode].completions).toBe(N.hold);
  }
  await cycleTier(page, "balanced");
  // Hybrid-composition quality changes.
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  for (let index = 0; index < N.composition; index += 1) {
    const tier = TIERS[index % 4];
    await cycleTier(page, tier);
    await expect.poll(() => lab(page, "composition", "mode")).toBe(tier === "lite" ? "dom-only" : "hybrid");
  }
  await cycleTier(page, "balanced");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  results.compositionQualityChanges = N.composition;

  // Route interruptions: leave (and return) while a composition timeline and a hold are running.
  for (let index = 0; index < N.routes; index += 1) {
    await lab(page, "composition", index % 2 ? "reverse" : "forward");
    await page.locator('[data-hold-card="decode"] .hold-control').focus();
    await page.keyboard.down("Enter");
    await expect.poll(() => state("decode")).toBe("charging");
    await page.getByRole("link", { name: index % 3 === 0 ? "assets" : "Work archive (no scene)", exact: true }).click();
    await page.keyboard.up("Enter");
    await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_MOTION__.labs["hold-decode"]))).toBe(false);
    await page.goBack();
    await waitScene(page, "diagnostic/asset-composition");
    await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
    expect(await state("decode")).toBe("idle");
  }
  results.routeInterruptions = N.routes;
  // Same reference state as before: the composition is on screen, so its marker is drawn.
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await cycleTier(page, "balanced");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  const after = { ...(await measure(page, "after stress (integrated, Balanced)")), holdListeners: await listeners() };
  await writeEvidence("stress-holds-composition.json", { results, before, after });
  expectSameState(before, after);
  expect(after.holdListeners).toEqual(before.holdListeners);
});
