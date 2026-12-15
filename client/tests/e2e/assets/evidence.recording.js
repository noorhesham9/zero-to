import { test } from "../fixtures.js";
import { evidenceShot, writeEvidence } from "../rendering/renderHelpers.js";
import { lab } from "../motion/motionHelpers.js";
import { allowAbortedFixtures, assets, quality, renderSnapshot, sceneInfo, throttle } from "./assetHelpers.js";

// Phase 02.5 evidence capture (only with ZT_EVIDENCE_DIR; video on). Pauses pace the recording for
// a human viewer; nothing is asserted from timing here.
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.setTimeout(180_000);
test.afterEach(({ guard }) => allowAbortedFixtures(guard));

test("recording — integrated: real loading, quality tiers, motion, hold, composition, idle", async ({ page }) => {
  const identities = [];
  const mark = async (label) => identities.push({ label, ...(await renderSnapshot(page))?.identity, tier: (await quality(page, "snapshot")).effectiveTier, variant: (await sceneInfo(page))?.markerVariant ?? null });
  // Real model and texture loading, slowed so it is visible.
  await page.goto("/__asset-lab/assets");
  await page.waitForFunction(() => window.__ZERO_TO_ASSETS__);
  const cdp = await throttle(page, 96 * 1024);
  await page.getByRole("button", { name: "Load fixture batch" }).click();
  await page.waitForTimeout(2500);
  await evidenceShot(page, "05b-batch-loading-progress.jpg");
  await page.waitForFunction(() => window.__ZERO_TO_RENDERING__?.snapshot()?.director?.activeId === "diagnostic/assets", null, { timeout: 60_000 });
  await page.waitForTimeout(2000);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await mark("assets scene ready");
  // Quality tiers on the continuous scene.
  for (const tier of ["ultra", "high", "balanced", "lite", "high"]) {
    await quality(page, "setPreference", tier);
    await page.waitForTimeout(1800);
    await mark(`tier ${tier}`);
  }
  // Integrated lab: GSAP motion across quality changes.
  await page.getByRole("navigation", { name: "Asset labs" }).getByRole("link", { name: "integrated", exact: true }).click();
  await page.waitForFunction(() => window.__ZERO_TO_RENDERING__?.snapshot()?.director?.activeId === "diagnostic/asset-composition");
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(1000);
  await lab(page, "composition", "seek", 0);
  await lab(page, "composition", "forward");
  await page.waitForTimeout(900);
  await quality(page, "setPreference", "ultra");
  await page.waitForTimeout(900);
  await quality(page, "setPreference", "balanced");
  await page.waitForTimeout(2200);
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(1200);
  await quality(page, "setPreference", "lite"); // readable DOM composition
  await page.waitForTimeout(1500);
  await quality(page, "setPreference", "high");
  await page.waitForTimeout(2500);
  await mark("composition after motion");
  // Hold to Decode survives a quality change while charging, then restores on release.
  const control = page.locator('[data-hold-card="decode"] .hold-control');
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await quality(page, "setPreference", "ultra");
  await page.waitForTimeout(1600);
  await page.mouse.up();
  await page.waitForTimeout(1500);
  await mark("after decode hold");
  // Back to the composition, idle.
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await lab(page, "composition", "seek", 0.5);
  await page.waitForTimeout(2500);
  await mark("idle");
  await writeEvidence("recording-identities.json", { note: "Renderer identity at each step of the integrated recording.", identities, assets: (await assets(page, "snapshot")).counters });
});
