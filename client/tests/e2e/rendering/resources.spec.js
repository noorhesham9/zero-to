import { test, expect } from "../fixtures.js";
import { SCENES, events, fixtures, gotoLab, labNavigate, snapshot, waitForActive, waitForRendererStatus, writeEvidence } from "./renderHelpers.js";

// Phase 02.3 — GPU resource ownership under repeated scene replacement (diagnostics build).
// renderer.info counts what three.js currently holds on the GPU side (geometries, textures,
// programs); the ledger counts resources owned through ResourceScope / SharedResourceRegistry.
// Neither proves total GPU memory; they detect unreleased objects and monotonic growth.

test.setTimeout(120_000);

const ORDER = ["replacement", "controlled", "geometry"];

async function measure(page, stage) {
  // Let React Three Fiber finish its idle-time disposal of declarative children.
  await expect
    .poll(async () => {
      const snap = await snapshot(page);
      return snap.memory.geometries;
    }, { timeout: 5_000 })
    .toBeLessThanOrEqual(10);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.invalidate());
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const snap = await snapshot(page);
  return {
    stage,
    activeId: snap.director.activeId,
    ownedLive: snap.ledger.live,
    ownedByKind: Object.fromEntries(Object.entries(snap.ledger.kinds).map(([kind, value]) => [kind, value.live])),
    sharedResources: snap.sharedResources,
    rendererGeometries: snap.memory.geometries,
    rendererTextures: snap.memory.textures,
    programs: snap.programs,
    drawCalls: snap.render.calls,
    repeatedDisposals: snap.ledger.repeatedDisposals,
    disposalErrors: snap.ledger.disposalErrors,
  };
}

test("repeated scene replacement and cancellation do not accumulate GPU resources", async ({ page }) => {
  await gotoLab(page, "geometry");
  const rows = [];

  // Warm-up: compile every program once (three.js keeps compiled programs cached).
  for (let cycle = 0; cycle < 2; cycle += 1) {
    for (const slug of ORDER) {
      await labNavigate(page, slug);
      await waitForActive(page, SCENES[slug]);
    }
  }
  const reference = await measure(page, "reference: geometry after warm-up");
  rows.push(reference);

  // 24 measured replacements (8 cycles of 3).
  let replacements = 0;
  for (let cycle = 0; cycle < 8; cycle += 1) {
    for (const slug of ORDER) {
      await labNavigate(page, slug);
      await waitForActive(page, SCENES[slug]);
      replacements += 1;
    }
    const row = await measure(page, `after ${replacements} replacements (geometry)`);
    rows.push(row);
    expect(row, row.stage).toMatchObject({
      activeId: SCENES.geometry,
      ownedLive: reference.ownedLive,
      sharedResources: reference.sharedResources,
      rendererGeometries: reference.rendererGeometries,
      rendererTextures: reference.rendererTextures,
      disposalErrors: 0,
    });
    expect(row.programs, "no shader program growth").toBeLessThanOrEqual(reference.programs);
  }
  expect(replacements).toBe(24);

  // Cancellation stress: 10 preparations of C are cancelled after allocating; their late results are disposed.
  for (let round = 0; round < 10; round += 1) {
    await fixtures(page, "gate", "prepare", SCENES.controlled);
    await labNavigate(page, "controlled");
    await expect.poll(() => fixtures(page, "reached", "prepare", SCENES.controlled)).toBe(true);
    await labNavigate(page, "geometry");
    await fixtures(page, "release", "prepare", SCENES.controlled);
  }
  await expect
    .poll(async () => (await events(page)).filter((e) => e.type === "discard-late" && e.sceneId === SCENES.controlled).length)
    .toBeGreaterThanOrEqual(10);
  await waitForActive(page, SCENES.geometry);
  const afterCancellation = await measure(page, "after 10 cancelled preparations (geometry)");
  rows.push(afterCancellation);
  expect(afterCancellation).toMatchObject({
    ownedLive: reference.ownedLive,
    rendererGeometries: reference.rendererGeometries,
    rendererTextures: reference.rendererTextures,
  });

  // A route without a scene releases every scene-owned and shared resource.
  await labNavigate(page, "none");
  await expect.poll(async () => (await snapshot(page)).director.status).toBe("idle");
  await expect.poll(async () => (await snapshot(page)).memory.geometries, { timeout: 5_000 }).toBe(0);
  const idle = await measure(page, "route without scene (none)");
  rows.push(idle);
  expect(idle).toMatchObject({ ownedLive: 0, sharedResources: 0, rendererGeometries: 0, rendererTextures: 0 });

  // Final shutdown: the renderer and its context are released.
  await page.evaluate(() => {
    window.__keptContext = document.querySelector("#scene-host canvas").getContext("webgl2");
    window.__ZERO_TO_RENDERER_CONTROLLER__.shutdown();
  });
  await waitForRendererStatus(page, "shutdown");
  await expect.poll(() => page.evaluate(() => window.__keptContext.isContextLost())).toBe(true);
  const final = await snapshot(page);
  rows.push({ stage: "final shutdown", activeId: null, ownedLive: final.ledger.live, sharedResources: final.sharedResources, contextLost: true });
  expect(final.ledger.live).toBe(0);

  const kinds = final.ledger.kinds;
  for (const [kind, counts] of Object.entries(kinds)) expect(counts.created, `${kind} created = disposed`).toBe(counts.disposed);
  await writeEvidence("gpu-resource-stress.json", { replacements, cancellations: 10, rows, ledgerTotals: kinds });
});
