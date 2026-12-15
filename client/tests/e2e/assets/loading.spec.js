import { test, expect } from "../fixtures.js";
import { evidenceShot, writeEvidence } from "../rendering/renderHelpers.js";
import { allowAbortedFixtures, allowFailures, assets, entriesOf, entry, gotoAssetLab, pixelDistance, quality, recordRequests, renderSnapshot, sample, sceneInfo, setPreference, throttle, waitScene } from "./assetHelpers.js";

// Phase 02.5 — real asset loading through the Asset Manager on the shared renderer (diagnostics
// build, headless Chromium: WebGL 2 on SwiftShader = software rendering, functional evidence only).
// Every asset below is a real file fetched over HTTP and decoded by the actual Three.js loaders.
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

const FIXTURES = "/__diagnostics-assets/";
test.afterEach(({ guard }) => allowAbortedFixtures(guard));
test.describe.configure({ timeout: 90_000 });
const KTX2_PLANE = { left: 0.62, right: 0.785, top: 0.354, bottom: 0.646 };
const quadrant = (col, row) => [KTX2_PLANE.left + (KTX2_PLANE.right - KTX2_PLANE.left) * (col ? 0.75 : 0.25), KTX2_PLANE.top + (KTX2_PLANE.bottom - KTX2_PLANE.top) * (row ? 0.75 : 0.25)];

/** Average several framebuffer samples around a point (the pattern has 8 px checks). */
async function averageAround(page, [x, y], spread = 0.012) {
  const points = [[0, 0], [spread, 0], [-spread, 0], [0, spread], [0, -spread], [spread, spread], [-spread, -spread]];
  const pixels = [];
  for (const [dx, dy] of points) pixels.push(await sample(page, x + dx, y + dy));
  return [0, 1, 2, 3].map((channel) => Math.round(pixels.reduce((sum, pixel) => sum + pixel[channel], 0) / pixels.length));
}

test("GLB, external-dependency glTF and KTX2 load through the Asset Manager and render on the shared renderer", async ({ page }) => {
  // An installed browser (channel) may render on the real GPU, where no software cap applies: it starts
  // with the same tier chosen by the user instead. The bundled Chromium must be capped automatically.
  const installed = Boolean(test.info().project.use.channel);
  if (installed) {
    await gotoAssetLab(page, "dom");
    await setPreference(page, "balanced"); // persisted for the next load
  }
  const requests = recordRequests(page);
  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  // Headless Chromium = SwiftShader → automatic quality starts capped at Balanced (software renderer).
  const automatic = await quality(page, "snapshot");
  if (!installed) {
    expect(automatic).toMatchObject({ preference: "auto", signals: { softwareRenderer: true } });
    expect(automatic.history[0]).toMatchObject({ from: "high", to: "balanced", cause: "signals" }); // the cap itself
    // From here the tier is fixed: on an overloaded machine automatic quality may rightly go to Lite.
    await setPreference(page, "balanced");
  }
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("balanced");
  const info = await sceneInfo(page);
  const q = await quality(page, "snapshot");
  expect(q.effectiveTier).toBe("balanced");
  expect(info).toMatchObject({ markerVariant: "balanced", markerTriangles: 320, patternAsset: "diag/pattern-ktx2", instances: 1 });

  const ktx2 = await entry(page, "diag/pattern-ktx2@1#ktx2");
  expect(ktx2.stage).toBe("ready");
  expect(ktx2.facts.container).toBe("KTX2");
  expect(ktx2.facts.transcodedTo).not.toMatch(/RGBA8/); // a GPU-compressed format was selected
  expect(ktx2.facts).toMatchObject({ mipLevels: 7, colorSpace: "srgb", roleColorSpaceMatches: true, transferBytes: 5856 });
  const cube = await entry(page, "diag/external-cube@1#gltf");
  expect(cube.facts).toMatchObject({ format: "GLTF", triangles: 12, textures: 1, externalDependencies: ["marker-external.bin", "marker-external-albedo.png"], transferBytes: 1906 + 840 + 607, dependencyBytes: 840 + 607 });
  const marker = await entry(page, "diag/marker@1#balanced");
  expect(marker.facts).toMatchObject({ format: "GLB", triangles: 320, vertices: 162, transferBytes: 8340 });

  // The real files were requested, including the glTF's external buffer and image, and the
  // locally served Basis transcoder (no CDN).
  for (const path of ["models/marker-balanced.glb", "models/marker-external.gltf", "models/marker-external.bin", "models/marker-external-albedo.png", "textures/pattern.ktx2"]) {
    expect(requests).toContain(FIXTURES + path);
  }
  expect(requests).toContain("/vendor/basis/basis_transcoder.js");
  expect(requests).toContain("/vendor/basis/basis_transcoder.wasm");
  expect(requests.filter((path) => path.includes("marker-ultra") || path.includes("marker-high"))).toEqual([]);

  // Rendered output (renderer framebuffer): the KTX2 quadrants carry the decoded colours.
  const tl = await averageAround(page, quadrant(0, 0));
  const tr = await averageAround(page, quadrant(1, 0));
  const bl = await averageAround(page, quadrant(0, 1));
  const br = await averageAround(page, quadrant(1, 1));
  expect(tl[0], "top-left orange").toBeGreaterThan(tl[2] + 40);
  expect(tr[1], "top-right lime").toBeGreaterThan(tr[2] + 40);
  expect(bl[2], "bottom-left blue").toBeGreaterThan(bl[0] + 40);
  expect(Math.min(...br.slice(0, 3)), "bottom-right light grey").toBeGreaterThan(120);
  expect(Math.max(...br.slice(0, 3)) - Math.min(...br.slice(0, 3))).toBeLessThan(40);
  // The glTF cube (centre) and the GLB marker (left) are drawn.
  expect((await sample(page, 0.5, 0.5))[3]).toBeGreaterThan(200);
  expect((await sample(page, 0.297, 0.5))[3]).toBeGreaterThan(200);
  await evidenceShot(page, "01-glb-gltf-ktx2-rendered.jpg");
  await writeEvidence("asset-loading.json", { scene: info, quality: { effectiveTier: q.effectiveTier, reasons: q.reasons }, entries: (await assets(page, "snapshot")).entries, pixels: { tl, tr, bl, br }, backend: (await renderSnapshot(page)).backend });
});

test("HDR environment: RGBE + PMREM on the shared renderer visibly changes the metallic marker", async ({ page }) => {
  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  // Reflections are enabled from High; manual High overrides the software-renderer cap.
  await setPreference(page, "high");
  await assets(page, "setEnvironment", "off");
  await expect.poll(async () => (await sceneInfo(page))?.environment).toBe("none");
  await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("high");
  const points = [[0.28, 0.45], [0.3, 0.55], [0.31, 0.48], [0.27, 0.52]];
  const rotationFreeze = async () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  await rotationFreeze();
  const without = [];
  for (const point of points) without.push(await sample(page, ...point));
  await assets(page, "setEnvironment", "studio");
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 15_000 }).toBe("applied");
  const withEnvironment = [];
  for (const point of points) withEnvironment.push(await sample(page, ...point));
  const difference = withEnvironment.reduce((sum, pixel, index) => sum + pixelDistance(pixel, without[index]), 0) / points.length;
  expect(difference, "environment lighting changes the rendered marker").toBeGreaterThan(30);
  const [studio] = await entriesOf(page, "diag/studio-hdr");
  expect(studio.stage).toBe("ready");
  expect(studio.facts).toMatchObject({ format: "Radiance RGBE", width: 64, height: 32, dataType: "half float" });
  expect(studio.facts.pmrem).toBeTruthy();
  // Served with Content-Encoding: gzip by the preview server: the transfer size is unknown.
  expect(studio.transfer.total).toBeNull();
  await evidenceShot(page, "04-hdr-environment-applied.jpg");
  // Balanced disables environment reflections: the lease is released, scene.environment cleared.
  await setPreference(page, "balanced");
  await expect.poll(async () => (await sceneInfo(page))?.environment).toBe("disabled-by-quality");
  await expect.poll(async () => (await entriesOf(page, "diag/studio-hdr"))[0]?.refs ?? 0).toBe(0);
  await writeEvidence("hdr-environment.json", { without, withEnvironment, difference, entry: studio });
});

test("real progress: determinate bytes for sized files, indeterminate for unknown sizes, never fabricated", async ({ page }) => {
  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  await assets(page, "setEnvironment", "off"); // the scene must not have the HDR in the cache yet
  await assets(page, "evictUnused", "diag/studio-hdr"); // on a real GPU the scene may have loaded it already
  await setPreference(page, "high"); // environment allowed, so the HDR can complete
  expect(await entriesOf(page, "diag/studio-hdr")).toEqual([]);
  await throttle(page, 24 * 1024);
  const key = await assets(page, "acquire", "diag/marker", { consumer: "test:progress", tier: "ultra" });
  // Sampled inside the page: round trips to the test process can be slower than the transfer, which
  // Chromium's DevTools throttling may also hold back for seconds and then deliver in bursts.
  const samples = await page.evaluate(async (handle) => {
    const list = [];
    for (const end = performance.now() + 60_000; performance.now() < end; ) {
      const progress = window.__ZERO_TO_ASSETS__.progress([handle]);
      list.push({ phase: progress.phase, loaded: progress.transfer.loaded, total: progress.transfer.total, fraction: progress.fraction, determinate: progress.determinate });
      if (progress.phase === "ready") break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return list;
  }, key);
  // Before the response headers arrive the size is not known yet: reported as indeterminate.
  const transferring = samples.filter((item) => item.phase === "transferring" && item.loaded > 0);
  expect(transferring.length, "several transfer samples while throttled").toBeGreaterThan(3);
  expect(transferring.every((item) => item.determinate && item.total === 113944)).toBe(true);
  expect(samples.filter((item) => item.total === null).every((item) => item.fraction === null && !item.determinate)).toBe(true);
  const loaded = transferring.map((item) => item.loaded);
  expect(new Set(loaded).size).toBeGreaterThan(2);
  expect(loaded.every((value, index) => index === 0 || value >= loaded[index - 1])).toBe(true);
  expect(transferring.every((item) => item.fraction < 1)).toBe(true);
  expect(samples.at(-1)).toMatchObject({ phase: "ready", fraction: 1, loaded: 113944 });
  await evidenceShot(page, "05-real-determinate-progress.jpg", { fullPage: true }); // the asset table is below the fold

  // Mixed batch with an unknown-size (gzip) file: aggregate progress is indeterminate.
  const hdr = await assets(page, "acquire", "diag/studio-hdr", { consumer: "test:progress" });
  const mixed = [];
  for (let index = 0; index < 300; index += 1) {
    const progress = await assets(page, "progress", [key, hdr]);
    mixed.push({ phase: progress.phase, determinate: progress.determinate, fraction: progress.fraction, total: progress.transfer.total, fromCache: progress.fromCache });
    if (progress.phase === "ready") break;
    await page.waitForTimeout(100);
  }
  expect(mixed[0]).toMatchObject({ determinate: false, fraction: null, total: null });
  expect(mixed.at(-1)).toMatchObject({ phase: "ready", fraction: 1 });
  await page.getByRole("button", { name: "Load fixture batch" }).click();
  await expect(page.getByTestId("asset-progress")).toHaveAttribute("data-determinate", "false");
  await evidenceShot(page, "06-indeterminate-unknown-size.jpg", { fullPage: true }); // the asset table is below the fold
  await expect(page.getByTestId("asset-progress")).toHaveAttribute("data-phase", "ready", { timeout: 30_000 });
  await writeEvidence("progress-samples.json", { determinate: samples, mixed });
  await assets(page, "releaseAll");
});

test("deduplication: concurrent consumers share one request and one entry; release follows the cache policy", async ({ page }) => {
  await gotoAssetLab(page, "dom");
  const requests = recordRequests(page);
  const before = (await assets(page, "snapshot")).counters;
  const a = await assets(page, "acquire", "diag/webp-sample", { consumer: "test:a" });
  const b = await assets(page, "acquire", "diag/webp-sample", { consumer: "test:b" });
  const [ra, rb] = await Promise.all([assets(page, "ready", a), assets(page, "ready", b)]);
  expect(ra.ok && rb.ok).toBe(true);
  expect(requests.filter((path) => path === "/project1.webp")).toHaveLength(1);
  const after = (await assets(page, "snapshot")).counters;
  expect(after.deduplicated - before.deduplicated).toBe(1);
  const [shared] = await entriesOf(page, "diag/webp-sample");
  expect(shared).toMatchObject({ refs: 2, stage: "ready" });
  expect(Object.keys(shared.consumers).sort()).toEqual(["test:a", "test:b"]);
  await evidenceShot(page, "07-shared-request-deduplication.jpg", { fullPage: true }); // the asset table is below the fold
  await assets(page, "release", a);
  expect((await entriesOf(page, "diag/webp-sample"))[0]).toMatchObject({ refs: 1, stage: "ready" });
  await assets(page, "release", b);
  // cache: "release" → disposed as soon as the last consumer leaves.
  expect(await entriesOf(page, "diag/webp-sample")).toEqual([]);
  // A retained asset is a cache hit on re-acquire: no second request.
  const p1 = await assets(page, "acquire", "diag/poster-image", { consumer: "test:c" });
  await assets(page, "ready", p1);
  await assets(page, "release", p1);
  const p2 = await assets(page, "acquire", "diag/poster-image", { consumer: "test:d" });
  expect((await assets(page, "ready", p2)).ok).toBe(true);
  expect(requests.filter((path) => path.endsWith("marker-poster.png"))).toHaveLength(1);
  expect((await assets(page, "snapshot")).counters.cacheHits - before.cacheHits).toBe(1);
  await assets(page, "release", p2);
});

test("cancellation: a shared transfer survives one consumer leaving and is aborted when the last leaves; queued work never starts", async ({ page, guard }) => {
  await gotoAssetLab(page, "dom");
  const requests = recordRequests(page);
  // 8 KB/s: the 114 KB Ultra marker needs ≈ 14 s, so it is still in flight when both consumers
  // leave, even on a slow, busy machine.
  await throttle(page, 8 * 1024);
  const a = await assets(page, "acquire", "diag/marker", { consumer: "test:a", tier: "ultra" });
  const b = await assets(page, "acquire", "diag/marker", { consumer: "test:b", tier: "ultra" });
  await expect.poll(async () => (await entry(page, "diag/marker@1#ultra"))?.transfer.loaded ?? 0, { timeout: 30_000 }).toBeGreaterThan(0);
  await assets(page, "release", a);
  const survivor = await entry(page, "diag/marker@1#ultra");
  expect(survivor).toMatchObject({ refs: 1, stage: "fetching" });
  const loadedBefore = survivor.transfer.loaded;
  await expect.poll(async () => (await entry(page, "diag/marker@1#ultra"))?.transfer.loaded ?? 0, { timeout: 15_000 }).toBeGreaterThan(loadedBefore);
  const counters = (await assets(page, "snapshot")).counters;
  await assets(page, "release", b);
  expect(await entry(page, "diag/marker@1#ultra")).toBeNull();
  expect((await assets(page, "snapshot")).counters.cancelledTransfers - counters.cancelledTransfers).toBe(1);

  // Queue: four transfers run (concurrency 4); a fifth waits and is cancelled before it starts.
  // A slower link with long latency keeps even the small files in flight while the fifth is queued
  // (at 24 KB/s a small file could finish first on a slow machine and free a slot).
  await throttle(page, 1024, 2000);
  const running = [];
  for (const [id, tier] of [["diag/marker", "ultra"], ["diag/marker", "high"], ["diag/external-cube", "high"], ["diag/webp-sample", "high"]]) {
    running.push(await assets(page, "acquire", id, { consumer: "test:fill", tier }));
  }
  const queued = await assets(page, "acquire", "diag/poster-image", { consumer: "test:queued", priority: 4 });
  const queue = (await assets(page, "snapshot")).queue;
  expect(queue.running).toBe(4);
  expect(queue.waitingKeys.join()).toContain("diag/poster-image");
  // Released straight away (a screenshot first could take long enough on a busy machine for a
  // running transfer to finish and the queued one to start).
  await assets(page, "release", queued);
  expect((await assets(page, "snapshot")).counters.cancelledQueued - counters.cancelledQueued).toBe(1);
  await evidenceShot(page, "08-asset-cancellation-queue.jpg", { fullPage: true }); // asset table below the fold: four running, one cancelled while queued
  for (const key of running) await assets(page, "release", key);
  await page.waitForTimeout(300);
  expect(requests.filter((path) => path.endsWith("marker-poster.png"))).toEqual([]);
  // Nothing is held or in flight. A small "retain" file that COMPLETED before its release stays
  // cached unused (correct); everything still transferring was aborted and removed.
  const left = (await assets(page, "snapshot")).entries;
  expect(left.filter((item) => item.refs > 0 || item.stage !== "ready")).toEqual([]);
  expect(left.every((item) => item.id !== "diag/poster-image")).toBe(true);
  // Aborted transfers show up as net::ERR_ABORTED: expected here.
  allowFailures(guard, (item) => item.includes("ERR_ABORTED") && item.includes("/__diagnostics-assets/") || item.includes("ERR_ABORTED") && item.includes("project1.webp"));
});

test("reference counting, bounded cache, LRU eviction and active-resource protection", async ({ page }) => {
  await gotoAssetLab(page, "dom");
  const ledger = async () => (await assets(page, "snapshot")).ledger;
  const baseline = await ledger();
  const ids = ["diag/poster-image", "diag/pattern-png", "diag/external-cube", "diag/marker"];
  for (const id of ids) {
    const key = await assets(page, "acquire", id, { consumer: "test:cache", tier: "balanced" });
    expect((await assets(page, "ready", key)).ok).toBe(true);
    await assets(page, "release", key);
  }
  let snapshot = await assets(page, "snapshot");
  expect(snapshot.cache).toMatchObject({ entries: 4, retainedUnused: 4 });
  expect(snapshot.leases).toBe(0);
  // Bounded: a budget of 2 entries evicts the least recently used unused entries.
  await assets(page, "setBudget", { maxEntries: 2 });
  snapshot = await assets(page, "snapshot");
  expect(snapshot.entries.map((item) => item.id).sort()).toEqual(["diag/external-cube", "diag/marker"]);
  expect(snapshot.counters.evictions).toBe(2);
  await evidenceShot(page, "10-resource-eviction.jpg", { fullPage: true }); // the asset table is below the fold
  // Active protection: held entries are never evicted, even over budget.
  const held = [];
  for (const id of ids) held.push(await assets(page, "acquire", id, { consumer: "test:held", tier: "balanced" }));
  for (const key of held) expect((await assets(page, "ready", key)).ok).toBe(true);
  await assets(page, "setBudget", { maxEntries: 1 });
  snapshot = await assets(page, "snapshot");
  expect(snapshot.cache.entries).toBe(4);
  expect(snapshot.entries.every((item) => item.refs === 1 && item.stage === "ready")).toBe(true);
  await evidenceShot(page, "09-reference-counting-cache.jpg", { fullPage: true }); // the asset table is below the fold
  for (const key of held) await assets(page, "release", key);
  expect((await assets(page, "snapshot")).cache.entries).toBe(1);
  await assets(page, "evictUnused");
  snapshot = await assets(page, "snapshot");
  expect(snapshot.cache.entries).toBe(0);
  // Every GPU-side object the entries created was disposed exactly once.
  const after = await ledger();
  expect(after.live).toEqual(baseline.live);
  expect(after.repeatedDisposals).toBe(baseline.repeatedDisposals);
  await writeEvidence("cache-eviction.json", { baseline, after, counters: snapshot.counters });
});

test("failures fall back safely: missing dependency, corrupt GLB, corrupt KTX2, invalid HDR", async ({ page, guard }) => {
  await gotoAssetLab(page, "assets", { scene: "diagnostic/assets" });
  const result = page.getByTestId("asset-fallback-result");
  await page.getByRole("button", { name: "Missing dependency" }).click();
  await expect(result).toContainText("diag/missing-dependency → delivered diag/marker");
  await page.getByRole("button", { name: "Corrupt GLB" }).click();
  await expect(result).toContainText("diag/invalid-model → delivered diag/marker");
  await page.getByRole("button", { name: "Corrupt KTX2" }).click();
  await expect(result).toContainText("diag/corrupted-ktx2 → delivered diag/pattern-png");
  const counters = (await assets(page, "snapshot")).counters;
  expect(counters.failures).toBeGreaterThanOrEqual(3);
  expect(counters.fallbacksUsed).toBeGreaterThanOrEqual(3);
  // Failures are not cached: nothing of the failed assets stays in the cache.
  const failedIds = ["diag/missing-dependency", "diag/invalid-model", "diag/corrupted-ktx2"];
  expect((await assets(page, "snapshot")).entries.filter((item) => failedIds.includes(item.id))).toEqual([]);
  await setPreference(page, "high");
  await assets(page, "setEnvironment", "invalid");
  await expect.poll(async () => (await sceneInfo(page))?.environment).toBe("failed");
  // The scene, renderer and DOM stay intact.
  expect((await renderSnapshot(page)).director.activeId).toBe("diagnostic/assets");
  expect((await renderSnapshot(page)).renderer.status).toBe("ready");
  await expect(page.getByRole("heading", { level: 1, name: "Asset lab" })).toBeVisible();
  await evidenceShot(page, "23-missing-asset-fallback.jpg", { fullPage: true }); // the asset table is below the fold
  // The deliberately missing buffer is a real 404 from the server.
  allowFailures(guard, (item) => item.startsWith("404") && item.includes("missing-dependency.bin"));
});

test("a required asset that never answers: the scene fails in bounded time, the page stays readable, other consumers keep their load", async ({ page, guard }) => {
  const waiting = [];
  let answer = false;
  await page.route("**/marker-external.gltf", async (route) => {
    if (answer) return route.continue();
    waiting.push(route); // the server accepts the request and stays silent
  });
  await gotoAssetLab(page, "integrated", { scene: "diagnostic/asset-composition" });
  const identity = (await renderSnapshot(page)).identity;
  const patient = await assets(page, "acquire", "diag/external-cube", { consumer: "patient", tier: "balanced", timeout: { stallMs: 120_000, totalMs: 120_000 } });
  await expect.poll(() => waiting.length).toBe(1);
  await assets(page, "setTimeouts", { stallMs: 1500 });
  await page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: "assets", exact: true }).click();
  await expect.poll(async () => (await renderSnapshot(page)).director.status, { timeout: 15_000 }).toBe("failed");
  const failed = await renderSnapshot(page);
  expect(failed.director).toMatchObject({ activeId: null, pendingId: null, failedId: "diagnostic/assets" });
  expect(failed.director.error).toContain("made no progress for 1500 ms");
  await expect(page.getByRole("heading", { level: 1, name: "Asset lab" })).toBeVisible();
  const snapshot = await assets(page, "snapshot");
  expect(snapshot.counters.timeouts).toBe(1);
  // Only the patient consumer is left, and its shared request was neither cancelled nor repeated.
  expect(snapshot.entries.filter((entry) => entry.refs > 0).map((entry) => [entry.id, entry.refs])).toEqual([["diag/external-cube", 1]]);
  expect(waiting).toHaveLength(1);
  // The late answer serves it, and the failed scene does not appear by itself.
  answer = true;
  await waiting[0].continue();
  expect(await assets(page, "ready", patient)).toMatchObject({ ok: true });
  expect((await renderSnapshot(page)).director.status).toBe("failed");
  // The next navigation works normally, without a new request for the shared asset.
  await page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: "integrated", exact: true }).click();
  await waitScene(page, "diagnostic/asset-composition");
  await page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: "assets", exact: true }).click();
  await waitScene(page, "diagnostic/assets");
  expect(waiting).toHaveLength(1);
  expect((await renderSnapshot(page)).identity).toEqual(identity);
  expect((await assets(page, "snapshot")).ledger.disposalErrors).toBe(0);
  expect(guard.pageErrors).toEqual([]);
});
