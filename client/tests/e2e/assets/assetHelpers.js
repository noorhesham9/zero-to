import { expect } from "../fixtures.js";

// Helpers for the Phase 02.5 asset and quality tests (diagnostics build).
// TECHNICAL ASSET AND QUALITY PROTOTYPES — NOT APPROVED FINAL V3 ART DIRECTION.

export const assets = (page, method, ...args) =>
  page.evaluate(([name, params]) => window.__ZERO_TO_ASSETS__[name](...params), [method, args]);
export const quality = (page, method, ...args) =>
  page.evaluate(([name, params]) => window.__ZERO_TO_QUALITY__[name](...params), [method, args]);
export const renderSnapshot = (page) => page.evaluate(() => window.__ZERO_TO_RENDERING__?.snapshot() ?? null);
export const sceneInfo = (page) => assets(page, "scene");
export const entry = async (page, key) => (await assets(page, "snapshot")).entries.find((item) => item.key === key) ?? null;
export const entriesOf = async (page, id) => (await assets(page, "snapshot")).entries.filter((item) => item.id === id);

export async function gotoAssetLab(page, lab = "assets", { scene } = {}) {
  await page.goto(`/__asset-lab/${lab}`);
  await expect(page.getByRole("heading", { level: 1, name: "Asset lab" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_ASSETS__ && window.__ZERO_TO_QUALITY__))).toBe(true);
  if (scene) await waitScene(page, scene);
}

export async function waitScene(page, sceneId, timeout = 20_000) {
  await expect.poll(async () => (await renderSnapshot(page))?.director?.activeId ?? null, { timeout, message: `scene ${sceneId}` }).toBe(sceneId);
}

export async function setPreference(page, preference) {
  await quality(page, "setPreference", preference);
  await expect.poll(async () => (await quality(page, "snapshot")).preference).toBe(preference);
}

/** Network throttling through the DevTools protocol (Chromium only). bytesPerSecond < 0 disables. */
export async function throttle(page, bytesPerSecond, latency = 20) {
  const client = await page.context().newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", { offline: false, latency: bytesPerSecond < 0 ? 0 : latency, downloadThroughput: bytesPerSecond, uploadThroughput: -1 });
  return client;
}

/** Record request URLs (path only) for the rest of the test. */
export function recordRequests(page) {
  const urls = [];
  page.on("request", (request) => urls.push(new URL(request.url()).pathname));
  return urls;
}

/** Remove expected local failures (a deliberately missing file, an aborted transfer) from the guard. */
export function allowFailures(guard, predicate) {
  const keep = guard.failed.filter((item) => !predicate(item));
  guard.failed.splice(0, guard.failed.length, ...keep);
}

/**
 * Transfers the Asset Manager aborts on purpose (its last consumer left: cancellation is the feature
 * under test) appear as net::ERR_ABORTED on diagnostic fixtures. Only those are accepted.
 */
// Aborted (not failed) requests for fixtures and for the transcoder are expected in the asset labs:
// cancellation aborts transfers, and a reload or navigation aborts what is still in flight (for
// example the Basis transcoder that the KTX2 pattern started fetching just before a reload).
export const allowAbortedFixtures = (guard) =>
  allowFailures(guard, (item) => item.endsWith("net::ERR_ABORTED") && (item.includes("/__diagnostics-assets/") || item.includes("/vendor/basis/")));

export const rgbOf = (pixel) => ({ r: pixel[0], g: pixel[1], b: pixel[2], a: pixel[3] });
export const sample = (page, x, y) => page.evaluate(([px, py]) => window.__ZERO_TO_RENDERING__.sample(px, py), [x, y]);
export const pixelDistance = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
