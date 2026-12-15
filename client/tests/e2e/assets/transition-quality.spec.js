import { test, expect } from "../fixtures.js";
import { writeEvidence } from "../rendering/renderHelpers.js";
import { allowAbortedFixtures, allowFailures, assets, gotoAssetLab, quality, renderSnapshot, sceneInfo, setPreference, waitScene } from "./assetHelpers.js";

// Phase 02.6 — Gate C: quality changes while the REAL Scene Director runs an active transition
// (?transition=1 installs the technical transition driver between the asset labs).
// Nothing here depends on sleeps: downloads are held by request interception and tier changes are
// applied from the transition's own progress notifications. Each phase always notifies its end value
// before it settles, so a slow frame can never jump over a step (polling per frame could miss one).
// FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.

const COMPOSITION = "diagnostic/asset-composition"; // route "integrated" (demand)
const ASSETS = "diagnostic/assets"; // route "assets" (continuous)
const VARIANT = { ultra: "ultra", high: "high", balanced: "balanced", lite: "lite-poster" };

test.setTimeout(90_000);
let invalidOperations = [];

async function open(page) {
  invalidOperations = [];
  page.on("console", (message) => {
    if (/INVALID_OPERATION/.test(message.text())) invalidOperations.push(message.text());
  });
  await gotoAssetLab(page, "integrated?transition=1", { scene: COMPOSITION });
  await setPreference(page, "high");
  await expectConsistent(page, COMPOSITION, "high");
}
const go = (page, slug) => page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: slug, exact: true }).click();

/** Hold every request whose path ends with `file` until the returned function is called. */
async function holdRequest(page, file, { fail = false } = {}) {
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  let seen = 0;
  await page.route(`**/${file}`, async (route) => {
    seen += 1;
    await gate;
    await (fail ? route.fulfill({ status: 404, body: "missing" }) : route.continue()).catch(() => {}); // aborted meanwhile
  });
  return { release, seen: () => seen };
}

/**
 * In the page: apply each step at the first progress notification that reaches it, inside its phase.
 * Also records the progress track, so a reset or a jump back is visible.
 */
const schedule = (page, steps) =>
  page.evaluate((plan) => {
    const record = (window.__gateC = { applied: [], track: [], done: false });
    const queue = [...plan];
    const lab = window.__ZERO_TO_MOTION__.labs.transition;
    const observe = () => {
      const snapshot = window.__ZERO_TO_RENDERING__.snapshot();
      const transition = snapshot.director.transition;
      const value = lab.value();
      const last = record.track.at(-1);
      // The driver ends a transition by resetting 1 to 0 (both look the same); only that step is not recorded.
      if (last?.[1] === "in" && last[2] === 1 && value === 0) return;
      if (transition) record.track.push([transition.token, transition.phase, value]);
      while (queue.length) {
        const step = queue[0];
        if (!transition || transition.phase !== step.phase || value < step.at) break;
        window.__ZERO_TO_QUALITY__.setPreference(step.tier);
        record.applied.push({ ...step, value, activeId: snapshot.director.activeId });
        queue.shift();
      }
    };
    const off = lab.onProgress(observe);
    const finish = () => {
      const transition = window.__ZERO_TO_RENDERING__.snapshot().director.transition;
      if (!transition && record.track.length) {
        record.done = true;
        off();
      } else requestAnimationFrame(finish);
    };
    requestAnimationFrame(finish);
  }, steps);

/** The latest tier won everywhere: controller, slot, rendered variant and leases. */
async function expectConsistent(page, scene, tier) {
  await waitScene(page, scene);
  await expect.poll(async () => (await renderSnapshot(page)).director.transition).toBeNull();
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant ?? null, { message: "the rendered variant follows the effective tier" }).toBe(VARIANT[tier]);
  expect((await quality(page, "snapshot")).effectiveTier).toBe(tier);
  await expect.poll(async () => await assets(page, "slots")).toMatchObject({ [scene]: { leaseCount: 1 } });
  const slots = await assets(page, "slots");
  expect(Object.keys(slots)).toEqual([scene]); // the retired scene's slot is gone
  const snapshot = await assets(page, "snapshot");
  expect(snapshot.entries.filter((entry) => entry.id === "diag/marker").reduce((sum, entry) => sum + entry.refs, 0)).toBe(1);
  expect(snapshot.ledger.disposalErrors).toBe(0);
  // A cancelled request closes its scope twice by design (on cancel and on its late settlement); the
  // second call is ignored and counted. Anything beyond that would be a real double disposal.
  const discarded = (await directorEvents(page)).filter((event) => event.type === "discard-late").length;
  expect(snapshot.ledger.repeatedDisposals).toBeLessThanOrEqual(discarded);
}
const directorEvents = (page) => page.evaluate(() => window.__ZERO_TO_RENDERING__.events());
const identity = async (page) => (await renderSnapshot(page)).identity;

/** One activation per committed token, one disposal per token, transition progress never goes back. */
async function expectCleanLifecycle(page) {
  const log = await directorEvents(page);
  for (const type of ["active", "dispose"]) {
    const tokens = log.filter((event) => event.type === type).map((event) => event.token);
    expect(new Set(tokens).size, `no double ${type}`).toBe(tokens.length);
  }
  const track = await page.evaluate(() => window.__gateC?.track ?? []);
  for (let index = 1; index < track.length; index += 1) {
    if (track[index][0] === track[index - 1][0] && track[index][1] === track[index - 1][1]) expect(track[index][2]).toBeGreaterThanOrEqual(track[index - 1][2]);
  }
  expect(invalidOperations).toEqual([]);
}

test.afterEach(({ guard }) => allowAbortedFixtures(guard));

test("1+2: the tier changes while the destination loads and the source stays visible; the latest tier is committed", async ({ page }) => {
  await open(page);
  const before = await identity(page);
  const cube = await holdRequest(page, "marker-external.gltf"); // required by the destination only
  await go(page, "assets");
  await expect.poll(() => cube.seen()).toBeGreaterThan(0);
  // The destination's own marker is ready; only the cube is missing.
  await expect.poll(async () => Object.keys(await assets(page, "slots")).length).toBe(2);
  await setPreference(page, "ultra");
  const during = await renderSnapshot(page);
  expect(during.director).toMatchObject({ activeId: COMPOSITION, pendingId: ASSETS });
  await expect.poll(async () => (await sceneInfo(page)).markerVariant).toBe("ultra"); // the source adapts too
  await setPreference(page, "balanced");
  cube.release();
  await expectConsistent(page, ASSETS, "balanced");
  expect(await identity(page)).toEqual(before);
  await expectCleanLifecycle(page);
});

const POINTS = [
  { name: "3: during transition-out", steps: [{ phase: "out", at: 0.15, tier: "ultra" }], final: "ultra" },
  { name: "4: immediately before the commit", steps: [{ phase: "out", at: 0.42, tier: "balanced" }], final: "balanced" },
  { name: "5: immediately after the commit", steps: [{ phase: "in", at: 0, tier: "ultra" }], final: "ultra" },
  { name: "6: during transition-in", steps: [{ phase: "in", at: 0.7, tier: "balanced" }], final: "balanced" },
  { name: "7: several changes in one transition", steps: [{ phase: "out", at: 0.05, tier: "ultra" }, { phase: "out", at: 0.2, tier: "lite" }, { phase: "in", at: 0.5, tier: "balanced" }, { phase: "in", at: 0.7, tier: "ultra" }], final: "ultra" },
  { name: "12: to Lite", steps: [{ phase: "out", at: 0.2, tier: "lite" }], final: "lite" },
  { name: "13: to Lite and back", steps: [{ phase: "out", at: 0.1, tier: "lite" }, { phase: "in", at: 0.6, tier: "high" }], final: "high" },
];
for (const { name, steps, final } of POINTS) {
  test(`${name} — both directions`, async ({ page }) => {
    await open(page);
    const before = await identity(page);
    const results = [];
    for (const [slug, scene] of [["assets", ASSETS], ["integrated", COMPOSITION]]) {
      await setPreference(page, "high");
      await schedule(page, steps);
      await go(page, slug);
      const scroll = await page.evaluate(() => window.scrollY);
      await expect.poll(() => page.evaluate(() => window.__gateC.done), { timeout: 20_000 }).toBe(true);
      await expectConsistent(page, scene, final);
      const record = await page.evaluate(() => window.__gateC);
      expect(record.applied.map((step) => step.tier)).toEqual(steps.map((step) => step.tier));
      expect(new Set(record.track.map(([token]) => token)).size).toBe(1); // one transition, not restarted
      expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
      await expectCleanLifecycle(page);
      results.push({ slug, applied: record.applied });
    }
    expect(await identity(page)).toEqual(before);
    expect((await page.evaluate(() => window.__ZERO_TO_MOTION__.stats())).activeTimelines).toBe(0);
    await writeEvidence(`02.6-gate-c-${name.split(":")[0]}.json`, results);
  });
}

test("8+9+10: rapid navigation, cancellation and Back while a variant is still loading", async ({ page }) => {
  await open(page);
  const before = await identity(page);
  await assets(page, "evictUnused");
  const ultra = await holdRequest(page, "marker-ultra.glb");
  await setPreference(page, "ultra");
  await expect.poll(() => ultra.seen()).toBeGreaterThan(0);
  await go(page, "assets"); // the destination waits for the same held variant
  await go(page, "quality"); // same scene, new route
  await go(page, "integrated"); // back to the still active scene: the pending request is cancelled
  await go(page, "assets");
  await setPreference(page, "balanced"); // the held variant is now obsolete
  await page.goBack(); // integrated again, during the tier change
  ultra.release();
  await expectConsistent(page, COMPOSITION, "balanced");
  await expectCleanLifecycle(page);
  const committed = (await directorEvents(page)).filter((event) => event.type === "active");
  // Cancelled requests never commit: every committed scene was entered exactly once.
  expect(committed.length).toBe((await directorEvents(page)).filter((event) => event.type === "enter").length);
  expect(await identity(page)).toEqual(before);
});

test("11: context loss during a transition while an asset is being prepared", async ({ page }) => {
  await open(page);
  const before = await identity(page);
  const cube = await holdRequest(page, "marker-external.gltf");
  await go(page, "assets");
  await expect.poll(() => cube.seen()).toBeGreaterThan(0);
  await setPreference(page, "ultra");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
  await expect.poll(async () => (await renderSnapshot(page)).director.status).toBe("suspended");
  await setPreference(page, "balanced"); // changed while nothing can be prepared
  cube.release();
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await expectConsistent(page, ASSETS, "balanced");
  // And a loss inside the out phase itself.
  await page.evaluate(() => {
    const tick = () => {
      if (window.__ZERO_TO_RENDERING__.snapshot().director.transition?.phase !== "out") return void requestAnimationFrame(tick);
      window.__ZERO_TO_QUALITY__.setPreference("high");
      window.__ZERO_TO_RENDERING__.loseContext();
    };
    tick();
  });
  await go(page, "integrated");
  await expect.poll(async () => (await renderSnapshot(page)).director.status).toBe("suspended");
  expect((await renderSnapshot(page)).director.transition).toBeNull();
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await expectConsistent(page, COMPOSITION, "high");
  await expectCleanLifecycle(page);
  expect(await identity(page)).toEqual(before);
});

test("14: a variant that fails to load during a transition keeps the previous variant; a later tier recovers", async ({ page, guard }) => {
  await open(page);
  await assets(page, "evictUnused");
  const broken = await holdRequest(page, "marker-ultra.glb", { fail: true });
  broken.release();
  await schedule(page, [{ phase: "out", at: 0.1, tier: "ultra" }]);
  await go(page, "assets");
  await expect.poll(() => page.evaluate(() => window.__gateC.done)).toBe(true);
  await waitScene(page, ASSETS);
  await expect.poll(async () => (await assets(page, "slots"))[ASSETS]?.failures ?? 0).toBeGreaterThan(0);
  expect((await sceneInfo(page)).markerVariant).toBe("high"); // correct fallback: still visible
  expect((await renderSnapshot(page)).director.status).toBe("active");
  await setPreference(page, "balanced");
  await expectConsistent(page, ASSETS, "balanced");
  await expectCleanLifecycle(page);
  allowFailures(guard, (item) => item.includes("marker-ultra.glb"));
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("15: a tier change around an instant transition is consistent", async ({ page }) => {
    await open(page);
    const before = await identity(page);
    for (const [slug, scene, tier] of [["assets", ASSETS, "ultra"], ["integrated", COMPOSITION, "lite"], ["assets", ASSETS, "balanced"]]) {
      await Promise.all([go(page, slug), quality(page, "setPreference", tier)]);
      await expectConsistent(page, scene, tier);
    }
    await expectCleanLifecycle(page);
    expect(await identity(page)).toEqual(before);
  });
});
