import { test, expect } from "../fixtures.js";
import { gotoMotion, holdToFull, lab, motionNavigate, renderSnapshot, stats, waitMotionIdle, waitScene } from "./motionHelpers.js";
import { writeEvidence } from "../rendering/renderHelpers.js";

// Phase 02.4 — motion and interaction stress (diagnostic foundation, not an endurance certificate).
// Counters are compared at equivalent reference states (same lab, same scene, motion idle).

test.setTimeout(240_000);

const counters = async (page, stage) => {
  const s = await stats(page);
  const r = await renderSnapshot(page);
  return {
    stage,
    liveTimelines: s.liveTimelines,
    activeTimelines: s.activeTimelines,
    scopes: s.liveScopes,
    scrollTriggers: s.scrollTriggers,
    pinSpacers: s.pinSpacers,
    frameSubscribers: s.scheduler.frameSubscribers,
    ownershipClaims: s.ownershipClaims,
    channelListeners: Object.values(s.channelListeners).reduce((a, b) => a + b, 0),
    poseListeners: s.poseListeners,
    ownedResources: r?.ledger.live ?? null,
    sharedResources: r?.sharedResources ?? null,
    gpuGeometries: r?.memory?.geometries ?? null,
    gpuTextures: r?.memory?.textures ?? null,
    programs: r?.programs ?? null,
    renderer: r ? `${r.identity.canvasId}/${r.identity.rendererId}/${r.identity.contextId}` : null,
    rendererCreations: r?.counters.rendererCreations ?? null,
    pendingTransition: r?.director?.transition ?? null,
  };
};

test("motion, hold, scroll and scene-replacement stress returns to the reference counters", async ({ page }) => {
  const rows = [];
  await gotoMotion(page, "unified", { scene: "diagnostic/motion" });
  await waitMotionIdle(page);
  const reference = await counters(page, "reference: unified lab, scene M idle");
  rows.push(reference);

  // 30 motion start/cancel cycles
  for (let i = 0; i < 30; i += 1) {
    await lab(page, "unified", "seek", 0);
    await lab(page, "unified", "play");
    await page.waitForTimeout(20);
    await lab(page, "unified", "cancel");
  }
  await waitMotionIdle(page);
  rows.push(await counters(page, "after 30 motion start/cancel cycles"));

  // 30 scene replacements with motion (motion scene ↔ render-lab scenes via the motion lab routes)
  const order = ["composition", "unified", "transition-b", "unified", "transition-a", "unified"];
  for (let i = 0; i < 30; i += 1) {
    const slug = order[i % order.length];
    await motionNavigate(page, slug);
    await waitScene(page, { composition: "diagnostic/composition", unified: "diagnostic/motion", "transition-a": "diagnostic/geometry", "transition-b": "diagnostic/replacement" }[slug]);
    if (slug === "unified") await lab(page, "unified", "play");
  }
  await motionNavigate(page, "unified");
  await waitScene(page, "diagnostic/motion");
  await waitMotionIdle(page);
  await lab(page, "unified", "cancel"); // the unified lab retains its last timeline for reverse; release it
  rows.push(await counters(page, "after 30 scene replacements with motion"));

  // holds: 20 each mode + 20 rapid re-press cycles (diagnostic timing override 150 ms)
  await page.goto("/__motion-lab/hold?holdMs=150");
  await waitScene(page, "diagnostic/motion");
  await waitMotionIdle(page);
  const holdReference = await counters(page, "reference: hold lab");
  rows.push(holdReference);
  for (const mode of ["create", "decode", "transform"]) {
    const control = page.locator(`[data-hold-card="${mode}"] .hold-control`);
    for (let i = 0; i < 20; i += 1) {
      await control.focus();
      await page.keyboard.down("Enter");
      await holdToFull(page, mode); // frame-driven charge: see holdToFull (Phase 02.6 Gate E)
      await page.keyboard.up("Enter");
      if (mode === "create") {
        expect(await lab(page, "hold-create", "state")).toBe("completed"); // persists after release
        await lab(page, "hold-create", "reset");
      }
      await expect.poll(() => lab(page, `hold-${mode}`, "state")).toBe("idle");
    }
    expect(await lab(page, `hold-${mode}`, "completions")).toBe(20);
  }
  const decode = page.locator('[data-hold-card="decode"] .hold-control');
  for (let i = 0; i < 20; i += 1) {
    await decode.focus();
    await page.keyboard.down("Enter");
    await page.waitForTimeout(60);
    await page.keyboard.up("Enter");
    await page.waitForTimeout(10);
    await page.keyboard.down("Enter"); // re-press during restoration
    await page.waitForTimeout(30);
    await page.keyboard.up("Enter");
  }
  await expect.poll(() => lab(page, "hold-decode", "state")).toBe("idle");
  await expect.poll(async () => (await stats(page)).scheduler.frameSubscribers).toBe(0);
  rows.push(await counters(page, "after 60 holds + 20 rapid re-press cycles"));

  const final = rows.at(-1);
  expect(final).toMatchObject({
    activeTimelines: 0,
    frameSubscribers: 0,
    ownershipClaims: holdReference.ownershipClaims,
    channelListeners: holdReference.channelListeners,
    ownedResources: holdReference.ownedResources,
    gpuGeometries: holdReference.gpuGeometries,
    renderer: "1/1/1",
    rendererCreations: 1,
    pendingTransition: null,
  });
  expect(rows[2]).toMatchObject({
    activeTimelines: 0,
    liveTimelines: reference.liveTimelines,
    scopes: reference.scopes,
    ownedResources: reference.ownedResources,
    sharedResources: reference.sharedResources,
    gpuGeometries: reference.gpuGeometries,
    gpuTextures: reference.gpuTextures,
    channelListeners: reference.channelListeners,
    renderer: "1/1/1",
  });
  expect(rows[2].programs).toBeLessThanOrEqual(reference.programs + 2);
  await writeEvidence("motion-stress.json", rows);
});
