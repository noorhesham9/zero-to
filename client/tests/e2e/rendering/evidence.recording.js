import { test } from "../fixtures.js";
import { SCENES, events, evidenceShot, fixtures, gotoLab, labNavigate, waitForActive, writeEvidence } from "./renderHelpers.js";

// Phase 02.3 evidence capture (runs only when ZT_EVIDENCE_DIR is set; see playwright.config.js).
// Records a short video of scene replacement through the persistent canvas and captures the lab's
// diagnostics readout. TECHNICAL RENDERING PROTOTYPES — NOT APPROVED V3 ART DIRECTION.
// The pauses only pace the recording for a human viewer; nothing is asserted from timing here.

test("record scene replacement and diagnostics readouts", async ({ page }) => {
  test.setTimeout(90_000);
  const pause = () => page.waitForTimeout(1200);
  await gotoLab(page, "geometry");
  await pause();
  for (const slug of ["replacement", "controlled", "geometry"]) {
    await labNavigate(page, slug);
    await waitForActive(page, SCENES[slug]);
    await pause();
  }
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await pause();
  await page.goBack();
  await waitForActive(page, SCENES.geometry);
  await pause();
  await evidenceShot(page, "12-renderer-identity-diagnostics.jpg");

  // Cancellation diagnostics: C is cancelled while preparing, its late result is discarded.
  await fixtures(page, "gate", "prepare", SCENES.controlled);
  await labNavigate(page, "controlled");
  await page.waitForFunction((id) => window.__ZERO_TO_RENDER_FIXTURES__.reached("prepare", id), SCENES.controlled);
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  await fixtures(page, "release", "prepare", SCENES.controlled);
  await page.waitForFunction(() => window.__ZERO_TO_RENDERING__.events().some((e) => e.type === "discard-late"));
  await page.locator(".render-lab__events summary").click();
  await page.waitForTimeout(700); // readout refresh interval is 500 ms
  await evidenceShot(page, "13-scene-cancellation-diagnostics.jpg", { fullPage: true });
});

test("measure activation requests and lifecycle timings (diagnostics build, local compressed preview)", async ({ page }) => {
  await page.goto("/__render-lab/none");
  const before = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name));
  await labNavigate(page, "geometry");
  await waitForActive(page, SCENES.geometry);
  const activation = await page.evaluate((known) =>
    performance.getEntriesByType("resource")
      .filter((entry) => !known.includes(entry.name))
      .map((entry) => ({ file: new URL(entry.name).pathname, transferSize: entry.transferSize, encodedBodySize: entry.encodedBodySize, durationMs: Math.round(entry.duration) })), before);
  const afterA = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name));
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  const replacement = await page.evaluate((known) =>
    performance.getEntriesByType("resource")
      .filter((entry) => !known.includes(entry.name))
      .map((entry) => ({ file: new URL(entry.name).pathname, transferSize: entry.transferSize, encodedBodySize: entry.encodedBodySize })), afterA);
  for (const slug of ["controlled", "geometry", "replacement", "geometry"]) {
    await labNavigate(page, slug);
    await waitForActive(page, SCENES[slug]);
  }
  const log = await events(page);
  const timings = [];
  for (const event of log.filter((e) => e.type === "active")) {
    const request = log.find((e) => e.type === "load-start" && e.token === event.token);
    if (request) timings.push({ scene: event.sceneId, token: event.token, loadStartToActiveMs: event.at - request.at });
  }
  const snap = await page.evaluate(() => window.__ZERO_TO_RENDERING__.snapshot());
  await writeEvidence("activation-network-and-timings.json", {
    note: "vite preview compresses responses (gzip); encodedBodySize is the compressed body size, transferSize adds headers. gzip-9 estimates are in PERFORMANCE-AND-BUNDLE-REPORT.md.",
    rendererInitMs: snap.counters.rendererInitMs,
    firstActivationRequests: activation,
    sceneReplacementRequests: replacement,
    sceneActivationTimings: timings,
    backend: snap.backend,
  });
});
