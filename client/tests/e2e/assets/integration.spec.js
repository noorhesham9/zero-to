import { test, expect } from "../fixtures.js";
import { evidenceShot, writeEvidence, waitForRendererStatus } from "../rendering/renderHelpers.js";
import { lab } from "../motion/motionHelpers.js";
import { emptySectionArea, expectReadableComposition, maxWhiteDuring } from "../motion/contrastHelpers.js";
import { allowAbortedFixtures, assets, entriesOf, gotoAssetLab, quality, recordRequests, renderSnapshot, sample, sceneInfo, setPreference } from "./assetHelpers.js";

// Phase 02.5 — quality changes and asset recovery while the accepted Phase 02.4 systems run:
// GSAP through MotionScope, ScrollTrigger, the three hold modes and the hybrid composition, on the
// one shared renderer (integrated lab, scene J uses the managed marker GLB and the KTX2 texture).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.afterEach(({ guard }) => allowAbortedFixtures(guard));

test.setTimeout(90_000);

const openIntegrated = async (page, query = "") => {
  await gotoAssetLab(page, `integrated${query}`, { scene: "diagnostic/asset-composition" });
  await expect.poll(async () => (await sceneInfo(page))?.markerKind).toBe("model");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
};

test("GSAP motion keeps its progress across quality changes, forward and reverse", async ({ page }) => {
  await openIntegrated(page);
  const identity = (await renderSnapshot(page)).identity;
  const values = [];
  const switches = [];
  await lab(page, "composition", "forward");
  const tiers = ["ultra", "high", "balanced"];
  for (let index = 0; index < 120; index += 1) {
    const value = await lab(page, "composition", "value");
    values.push(value);
    if (value > 0.15 * (switches.length + 1) && switches.length < tiers.length) {
      await quality(page, "setPreference", tiers[switches.length]);
      switches.push({ at: value, tier: tiers[switches.length] });
    }
    if (value >= 1) break;
    await page.waitForTimeout(40);
  }
  expect(switches).toHaveLength(3);
  expect(values.at(-1)).toBe(1);
  expect(values.every((value, index) => index === 0 || value >= values[index - 1] - 1e-6), "forward progress never jumps back").toBe(true);
  await evidenceShot(page, "17-quality-change-during-gsap.jpg");
  const reverse = [];
  await lab(page, "composition", "reverse");
  let switched = false;
  for (let index = 0; index < 120; index += 1) {
    const value = await lab(page, "composition", "value");
    reverse.push(value);
    if (!switched && value < 0.5) {
      await quality(page, "setPreference", "high");
      switched = true;
    }
    if (value <= 0) break;
    await page.waitForTimeout(40);
  }
  expect(reverse.at(-1)).toBe(0);
  expect(reverse.every((value, index) => index === 0 || value <= reverse[index - 1] + 1e-6)).toBe(true);
  expect((await renderSnapshot(page)).identity).toEqual(identity);
  await expect.poll(async () => (await page.evaluate(() => window.__ZERO_TO_MOTION__.stats())).activeTimelines).toBe(0);
  await writeEvidence("quality-during-gsap.json", { forward: values, switches, reverse });
});

const holdState = (page, mode) => lab(page, `hold-${mode}`, "state");
const holdProgress = (page, mode) => lab(page, `hold-${mode}`, "progress");
async function pressHold(page, mode) {
  const control = page.locator(`[data-hold-card="${mode}"] .hold-control`);
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

for (const mode of ["create", "decode", "transform"]) {
  test(`hold to ${mode}: quality changes while charging, completed and restoring keep the mode's semantics`, async ({ page }) => {
    // 4 s charge (diagnostics timing override): room for two quality changes while charging.
    await openIntegrated(page, "?holdMs=4000");
    await pressHold(page, mode);
    await expect.poll(() => holdState(page, mode)).toBe("charging");
    await page.waitForTimeout(450);
    const before = await holdProgress(page, mode);
    await setPreference(page, "ultra");
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe("ultra");
    expect(await holdState(page, mode)).toBe("charging");
    expect(await holdProgress(page, mode)).toBeGreaterThanOrEqual(before);
    await setPreference(page, "lite"); // the heaviest change: poster variant, DOM composition
    expect(await holdState(page, mode)).toBe("charging");
    await expect.poll(() => holdState(page, mode), { timeout: 8000 }).toMatch(/completed|active/);
    await setPreference(page, "balanced");
    expect(await holdState(page, mode)).toMatch(/completed|active/);
    expect(await lab(page, `hold-${mode}`, "lastCancelReason")).toBeNull();
    await evidenceShot(page, `${18 + ["create", "decode", "transform"].indexOf(mode)}-quality-during-${mode}.jpg`);
    await page.mouse.up();
    if (mode === "create") {
      await page.waitForTimeout(700);
      await setPreference(page, "high");
      await page.waitForTimeout(300);
      expect(await holdState(page, mode)).toBe("completed");
      expect(await holdProgress(page, mode)).toBe(1);
      await expect(page.getByTestId("hold-create-result")).toHaveAttribute("data-visible", "true");
    } else {
      await expect.poll(() => holdState(page, mode)).toBe("restoring");
      await setPreference(page, "high"); // quality change during restoration
      await expect.poll(() => holdState(page, mode), { timeout: 8000 }).toBe("idle");
      expect(await holdProgress(page, mode)).toBe(0);
      await expect(page.getByTestId(`hold-${mode}-result`)).toHaveAttribute("data-visible", "false");
    }
    expect(await lab(page, `hold-${mode}`, "completions")).toBe(1);
  });
}

test("hybrid composition stays aligned at every tier; Lite switches to the readable DOM composition", async ({ page }) => {
  await openIntegrated(page);
  const host = await page.locator("#scene-host").boundingBox();
  const observed = [];
  for (const tier of ["ultra", "high", "balanced"]) {
    await setPreference(page, tier);
    await expect.poll(async () => (await sceneInfo(page))?.markerVariant).toBe(tier);
    await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
    await lab(page, "composition", "seek", 0.42);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const pose = await lab(page, "composition", "pose");
    const behind = page.getByTestId("hc-behind");
    const vars = await behind.evaluate((segment) => ({ x: parseFloat(segment.style.getPropertyValue("--hc-x")), y: parseFloat(segment.style.getPropertyValue("--hc-y")), r: parseFloat(segment.style.getPropertyValue("--hc-r")) }));
    const segmentBox = await behind.boundingBox();
    // The mask circle (segment coordinates) is the rendered silhouette (viewport coordinates).
    expect(Math.abs(vars.x + segmentBox.x - (pose.screen.x + host.x))).toBeLessThan(1.5);
    expect(Math.abs(vars.y + segmentBox.y - (pose.screen.y + host.y))).toBeLessThan(1.5);
    expect(Math.abs(vars.r - pose.screen.r)).toBeLessThan(1.5);
    const centre = await sample(page, pose.screen.x / host.width, pose.screen.y / host.height);
    const outside = await sample(page, (pose.screen.x + pose.screen.r + 6) / host.width, pose.screen.y / host.height);
    expect(centre[3], `${tier}: silhouette drawn at the mask centre`).toBe(255);
    expect(outside[3], `${tier}: transparent just outside the mask`).toBe(0);
    observed.push({ tier, pose: pose.screen, mask: vars, dpr: (await renderSnapshot(page)).canvas.dpr });
  }
  // Pose in CSS pixels is independent of the drawing-buffer resolution.
  expect(new Set(observed.map((item) => Math.round(item.pose.x * 10))).size).toBe(1);
  await evidenceShot(page, "21-composition-quality-aligned.jpg");
  await setPreference(page, "lite");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  expect(await page.getByTestId("hc-behind").evaluate((element) => getComputedStyle(element).maskImage)).toBe("none");
  const readable = await expectReadableComposition(page, "lite");
  await evidenceShot(page, "21b-composition-lite-dom.jpg");
  await setPreference(page, "high");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await writeEvidence("composition-quality.json", { observed, liteReadable: readable });
});

test("ScrollTrigger progress is preserved by quality changes", async ({ page }) => {
  await openIntegrated(page);
  const pinned = page.locator(".motion-lab__pinned");
  await pinned.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.mouse.wheel(0, 300);
  await expect.poll(() => lab(page, "scroll", "value")).toBeGreaterThan(0);
  await page.waitForTimeout(400);
  const before = await lab(page, "scroll", "value");
  const trigger = await lab(page, "scroll", "trigger");
  const scrollY = await page.evaluate(() => window.scrollY);
  await setPreference(page, "ultra");
  await setPreference(page, "lite");
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  expect(await lab(page, "scroll", "trigger")).toEqual(trigger);
  expect(Math.abs((await lab(page, "scroll", "value")) - before)).toBeLessThan(0.01);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => lab(page, "scroll", "value")).toBeGreaterThan(before);
  await page.mouse.wheel(0, -500);
  await expect.poll(() => lab(page, "scroll", "value")).toBeLessThan(before);
});

test("a draw that needs a new shader program between the context loss and its event is skipped, not a crash", async ({ page }) => {
  // Found by repetition under load: three.js throws "Cannot read properties of null (reading
  // 'trim')" when it compiles a program on a lost context. The probe reproduces that ordering
  // deterministically: loseContext() and a draw with a brand-new program in the same task.
  await openIntegrated(page);
  const identity = (await renderSnapshot(page)).identity;
  const skipped = await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContextAndDrawNewProgram());
  expect(skipped).toBeGreaterThanOrEqual(1);
  await waitForRendererStatus(page, "context-lost");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  expect((await renderSnapshot(page)).identity.canvasId).toBe(identity.canvasId);
});

test("context loss: the queue pauses, cancelled work never starts, the environment is rebuilt on restore and the fallback stays readable", async ({ page }) => {
  const requests = recordRequests(page);
  // The readability checks during the loss take screenshots, which can exceed the 5 s restoration
  // timeout on a loaded test machine; the diagnostics-only override keeps the lost state inspectable.
  // (The 5 s timeout itself is covered by the Phase 02.3 recovery tests.)
  await openIntegrated(page, "?restoreTimeoutMs=30000");
  await setPreference(page, "high");
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 15_000 }).toBe("applied");
  const environmentGeneration = (await sceneInfo(page)).environmentGeneration;
  const before = await assets(page, "snapshot");
  const identity = (await renderSnapshot(page)).identity;
  const area = await emptySectionArea(page);
  let queuedKey;
  let cancelledKey;
  const loss = await maxWhiteDuring(page, area, async () => {
    expect(await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext())).toBe(true);
    await waitForRendererStatus(page, "context-lost");
    await expect.poll(async () => (await assets(page, "snapshot")).queue.paused).toBe(true);
    queuedKey = await assets(page, "acquire", "diag/pattern-png", { consumer: "test:during-loss" });
    cancelledKey = await assets(page, "acquire", "diag/webp-sample", { consumer: "test:cancel-during-loss" });
    await expect.poll(() => lab(page, "composition", "mode")).toBe("dom-only");
  });
  expect(loss.maxWhiteShare, "no white frame during loss").toBeLessThan(0.01);
  expect((await assets(page, "describe", queuedKey)).progress.stage).toBe("queued");
  await assets(page, "release", cancelledKey);
  const readable = await expectReadableComposition(page, "context lost with assets");
  await evidenceShot(page, "24-context-loss-assets-fallback.jpg");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await waitForRendererStatus(page, "ready");
  expect((await assets(page, "ready", queuedKey)).ok).toBe(true);
  await expect.poll(() => lab(page, "composition", "mode")).toBe("hybrid");
  await expect.poll(async () => (await sceneInfo(page))?.environment, { timeout: 15_000 }).toBe("applied");
  const after = await assets(page, "snapshot");
  expect(after.gpu.generation).toBe(before.gpu.generation + 1);
  expect(after.counters.cancelledQueued - before.counters.cancelledQueued).toBe(1);
  expect(requests.filter((path) => path === "/project1.webp")).toEqual([]);
  const [studio] = await entriesOf(page, "diag/studio-hdr");
  expect(studio.gpuGeneration).toBe(after.gpu.generation); // rebuilt for the restored context
  expect((await sceneInfo(page)).environmentGeneration).toBeGreaterThanOrEqual(environmentGeneration);
  const restored = await renderSnapshot(page);
  expect(restored.identity.canvasId).toBe(identity.canvasId);
  expect(restored.director.activeId).toBe("diagnostic/asset-composition");
  await evidenceShot(page, "25-context-restored-assets.jpg");
  await assets(page, "release", queuedKey);
  await writeEvidence("context-loss-assets.json", { before: { generation: before.gpu.generation, counters: before.counters }, after: { generation: after.gpu.generation, counters: after.counters }, readable, screencast: { frames: loss.frames, maxWhiteShare: loss.maxWhiteShare } });
});
