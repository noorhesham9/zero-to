import { test } from "../fixtures.js";
import { gotoMotion, lab, waitMotionIdle } from "./motionHelpers.js";
import { evidenceShot, writeEvidence } from "../rendering/renderHelpers.js";

// Phase 02.4 evidence capture (only with ZT_EVIDENCE_DIR; video on). Pauses pace the recordings for
// a human viewer; nothing is asserted from timing here.
// TECHNICAL MOTION AND COMPOSITION PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

test.setTimeout(120_000);

test("recording — hybrid composition moving overlap, forward and reverse, then DOM-only", async ({ page }) => {
  await gotoMotion(page, "composition", { scene: "diagnostic/composition" });
  await page.locator(".hc-section").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(800);
  await lab(page, "composition", "seek", 0);
  await page.waitForTimeout(500);
  await lab(page, "composition", "forward");
  await page.waitForTimeout(1300);
  await evidenceShot(page, "13a-composition-forward-mid.jpg");
  await page.waitForTimeout(1500);
  await lab(page, "composition", "reverse");
  await page.waitForTimeout(1200);
  await evidenceShot(page, "13b-composition-reverse-mid.jpg");
  await page.waitForTimeout(1600);
  await lab(page, "composition", "forward");
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext()); // readable DOM-only composition
  await page.waitForTimeout(1200);
  await evidenceShot(page, "16-context-loss-composition-dom-only.jpg");
  await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  await page.waitForTimeout(1200);
});

test("recording — unified DOM + 3D motion with reversal", async ({ page }) => {
  await gotoMotion(page, "dom", { api: "unified" });
  await lab(page, "unified", "play");
  await page.waitForTimeout(600);
  await evidenceShot(page, "02-dom-only-motion-no-canvas.jpg");
  await gotoMotion(page, "unified", { scene: "diagnostic/motion" });
  await waitMotionIdle(page);
  await lab(page, "unified", "seek", 0.5);
  await page.waitForTimeout(400);
  await evidenceShot(page, "03-synchronized-dom-and-3d-progress-0.5.jpg");
  await lab(page, "unified", "seek", 0);
  await page.waitForTimeout(400);
  await lab(page, "unified", "play");
  await page.waitForTimeout(1500);
  await lab(page, "unified", "reverse");
  await page.waitForTimeout(600);
  await evidenceShot(page, "04-timeline-reversal.jpg");
  await page.waitForTimeout(1200);
});

test("recording — hold modes: create persists, decode and transform restore, re-press", async ({ page }) => {
  await gotoMotion(page, "hold", { api: "hold-create", scene: "diagnostic/motion" });
  const hold = async (mode, ms) => {
    const box = await page.locator(`[data-hold-card="${mode}"] .hold-control`).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(ms);
    await page.mouse.up();
  };
  await hold("create", 700); // early release: reverses
  await page.waitForTimeout(150);
  await evidenceShot(page, "07-create-early-release-restoring.jpg");
  await page.waitForTimeout(800);
  await hold("create", 1900); // completes and persists
  await page.waitForTimeout(900);
  await hold("decode", 1900);
  await page.waitForTimeout(900);
  const box = await page.locator('[data-hold-card="transform"] .hold-control').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1900);
  await evidenceShot(page, "10a-transform-completed-while-held.jpg");
  await page.mouse.up();
  await page.waitForTimeout(800);
  await evidenceShot(page, "10b-transform-restored-create-still-completed.jpg");
  await page.waitForTimeout(500);
});

test("recording — native scroll with a pinned section, forward and reverse", async ({ page }) => {
  await gotoMotion(page, "scroll", { scene: "diagnostic/motion" });
  await page.mouse.move(400, 400);
  for (let i = 0; i < 30; i += 1) {
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(60);
  }
  for (let i = 0; i < 20; i += 1) {
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(500);
});

test("screenshots — ownership lab and motion stress readout", async ({ page }) => {
  await gotoMotion(page, "ownership", { scene: "diagnostic/motion" });
  await lab(page, "ownership", "startAmbient");
  await page.locator(".hold-control").focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(600);
  await evidenceShot(page, "17-ownership-hold-preempts-ambient.jpg");
  await page.keyboard.up("Space");
  const stats = await page.evaluate(() => window.__ZERO_TO_MOTION__.stats());
  await writeEvidence("motion-stats-ownership-lab.json", stats);
});
