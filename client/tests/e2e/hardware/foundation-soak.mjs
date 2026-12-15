// Phase 02.6 — long-session resource soak (manual tool, not part of `npx playwright test`).
//   node tests/e2e/hardware/foundation-soak.mjs <minutes> <hardware|software> <output.json>
// Needs the diagnostics build served on 127.0.0.1:4318. Real elapsed time, real assets, one page for the
// whole session. Measurements are taken at ONE equivalent reference state (assets scene, Balanced,
// unused cache evicted, garbage collected), so snapshots are comparable.
// FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { chromium } from "@playwright/test";

const run = promisify(execFile);
const [minutes = "5", mode = "software", output = "soak.json"] = process.argv.slice(2);
const hardware = mode === "hardware";
const durationMs = Number(minutes) * 60_000;
const COMPOSITION = "diagnostic/asset-composition";
const ASSETS = "diagnostic/assets";
const TIERS = ["ultra", "high", "balanced", "lite"];

const browser = await chromium.launch(hardware ? { channel: "chrome", headless: false } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const problems = { pageErrors: [], invalidOperations: 0, external: [] };
page.on("pageerror", (error) => problems.pageErrors.push(String(error)));
page.on("console", (message) => {
  if (/INVALID_OPERATION/.test(message.text())) problems.invalidOperations += 1;
});
await page.route("**/*", (route) => {
  if (new URL(route.request().url()).hostname === "127.0.0.1") return route.continue();
  problems.external.push(route.request().url());
  return route.abort();
});
const cdp = await page.context().newCDPSession(page);
const browserCdp = await browser.newBrowserCDPSession();
await cdp.send("Performance.enable");

const call = (root, method, ...args) => page.evaluate(([r, m, a]) => window[r][m](...a), [root, method, args]);
const assets = (method, ...args) => call("__ZERO_TO_ASSETS__", method, ...args);
const quality = (method, ...args) => call("__ZERO_TO_QUALITY__", method, ...args);
const render = () => page.evaluate(() => window.__ZERO_TO_RENDERING__.snapshot());
const stats = () => page.evaluate(() => window.__ZERO_TO_MOTION__.stats());
const lab = (name, method, ...args) => page.evaluate(([n, m, a]) => window.__ZERO_TO_MOTION__.labs[n][m](...a), [name, method, args]);
const until = async (label, predicate, timeout = 60_000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await predicate().catch(() => false)) return;
    await page.waitForTimeout(60);
  }
  throw new Error(`timeout: ${label}`);
};
const go = async (name, scene) => {
  await page.getByRole("link", { name, exact: true }).click();
  await until(`scene ${scene}`, async () => (await render()).director.activeId === scene);
};
const tier = async (value) => {
  await quality("setPreference", value);
  await until(`variant ${value}`, async () => (await assets("scene"))?.markerVariant === (value === "lite" ? "lite-poster" : value));
};

async function processes() {
  const { processInfo } = await browserCdp.send("SystemInfo.getProcessInfo");
  const ids = processInfo.map((item) => item.id);
  let memory = {};
  try {
    const { stdout } = await run("powershell", ["-NoProfile", "-Command", `Get-Process -Id ${ids.join(",")} -ErrorAction SilentlyContinue | ForEach-Object { "$($_.Id) $($_.PrivateMemorySize64)" }`]);
    memory = Object.fromEntries(stdout.trim().split(/\r?\n/).map((line) => line.split(" ").map(Number)));
  } catch { /* reported as null below */ }
  const by = {};
  for (const item of processInfo) {
    by[item.type] ??= { count: 0, cpuSeconds: 0, privateMB: 0 };
    by[item.type].count += 1;
    by[item.type].cpuSeconds += Math.round(item.cpuTime);
    by[item.type].privateMB += Math.round((memory[item.id] ?? 0) / 1048576);
  }
  return by;
}
async function gpu() {
  if (!hardware) return null;
  try {
    const { stdout } = await run("nvidia-smi", ["--query-gpu=memory.used,temperature.gpu,utilization.gpu", "--format=csv,noheader,nounits"]);
    const [memoryMB, temperatureC, utilization] = stdout.trim().split(",").map(Number);
    return { wholeGpuMemoryMB: memoryMB, temperatureC, utilization };
  } catch {
    return null;
  }
}

const started = Date.now();
const counts = { cycles: 0, sceneReplacements: 0, qualityChanges: 0, acquireRelease: 0, cancellations: 0, evictions: 0, holds: 0, compositionRuns: 0, scrolls: 0, contextLosses: 0, routes: 0, automaticChanges: 0 };
const snapshots = [];

async function measure(label) {
  await go("assets", ASSETS);
  await tier("lite");
  await tier("balanced");
  await assets("releaseAll");
  await assets("evictUnused");
  await page.waitForTimeout(500);
  await cdp.send("HeapProfiler.collectGarbage");
  await page.waitForTimeout(300);
  const { metrics } = await cdp.send("Performance.getMetrics");
  const metric = (name) => metrics.find((item) => item.name === name)?.value;
  const r = await render();
  const a = await assets("snapshot");
  const m = await stats();
  const q = await quality("snapshot");
  const row = {
    label, minute: +((Date.now() - started) / 60_000).toFixed(1), cycles: counts.cycles,
    heapMB: +(metric("JSHeapUsedSize") / 1048576).toFixed(2), domNodes: metric("Nodes"), listeners: metric("JSEventListeners"), documents: metric("Documents"),
    identity: r.identity, geometries: r.memory.geometries, textures: r.memory.textures, programs: r.programs,
    ledgerLive: a.ledger.live, kinds: Object.fromEntries(Object.entries(a.ledger.kinds).map(([kind, value]) => [kind, value.live])), disposalErrors: a.ledger.disposalErrors,
    cacheEntries: a.cache.entries, cacheBytesEstimate: a.cache.bytesEstimate, leases: a.leases, queue: { running: a.queue.running, waiting: a.queue.waiting }, gpuServices: a.gpu.services, modelInstances: a.instances.live,
    timelines: m.activeTimelines, scopes: m.scopes, scrollTriggers: m.scrollTriggers, frameSubscribers: m.scheduler.frameSubscribers, qualityListeners: q.listeners,
    processes: await processes(), gpu: await gpu(),
  };
  snapshots.push(row);
  save("running");
  console.log(JSON.stringify({ ...row, kinds: undefined, identity: undefined }));
  return row;
}
const save = (status, error) => writeFileSync(output, `${JSON.stringify({ status, error, mode, minutesRequested: Number(minutes), minutesElapsed: +((Date.now() - started) / 60_000).toFixed(1), backend, counts, problems, snapshots }, null, 1)}\n`);

async function hold(mode_) {
  const control = page.locator(`[data-hold-card="${mode_}"] .hold-control`);
  await control.focus();
  await page.keyboard.down("Enter");
  await until(`${mode_} full`, async () => /completed|active/.test(await lab(`hold-${mode_}`, "state")));
  await page.keyboard.up("Enter");
  if (mode_ === "create") {
    if ((await lab("hold-create", "state")) !== "completed") throw new Error("create did not persist");
    await lab("hold-create", "reset");
  }
  await until(`${mode_} idle`, async () => (await lab(`hold-${mode_}`, "state")) === "idle");
  counts.holds += 1;
}

async function cycle(index) {
  await go("integrated", COMPOSITION);
  counts.sceneReplacements += 1;
  await lab("composition", index % 2 ? "reverse" : "forward");
  for (const value of [TIERS[index % 4], TIERS[(index + 2) % 4]]) {
    await tier(value);
    counts.qualityChanges += 1;
  }
  for (const name of ["create", "decode", "transform"]) await hold(name);
  await page.mouse.move(640, 400);
  for (let step = 0; step < 8; step += 1) await page.mouse.wheel(0, 500);
  for (let step = 0; step < 8; step += 1) await page.mouse.wheel(0, -500);
  counts.scrolls += 1;
  await lab("composition", "seek", 0);
  await lab("composition", "forward");
  counts.compositionRuns += 2;
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await until("no scene", async () => (await render()).director.activeId === null);
  counts.routes += 1;
  await page.goBack();
  await go("assets", ASSETS);
  counts.sceneReplacements += 2;
  for (const id of ["diag/webp-sample", "diag/poster-image", "diag/external-cube", "diag/studio-hdr"]) {
    const key = await assets("acquire", id, { consumer: "soak", tier: "high" });
    const result = await assets("ready", key);
    if (!result.ok) throw new Error(`asset ${id}: ${result.error}`);
    await assets("release", key);
    counts.acquireRelease += 1;
  }
  await assets("evictUnused");
  counts.evictions += 1;
  for (let step = 0; step < 4; step += 1) {
    const key = await assets("acquire", "diag/marker", { consumer: "soak:cancel", tier: "ultra" });
    await assets("release", key);
    counts.cancellations += 1;
  }
  // Automatic quality under a real load, then a rest (idle intervals are part of a real session).
  await quality("setPreference", "auto");
  const before = (await quality("snapshot")).history.length;
  await assets("setGpuLoad", hardware ? 3000 : 600);
  await page.waitForTimeout(4000);
  await assets("setGpuLoad", 0);
  await page.waitForTimeout(3000);
  counts.automaticChanges += Math.max(0, (await quality("snapshot")).history.length - before);
  // Three losses per session: one during the warm-up, one after each third of the time. The renderer
  // policy stops after a fourth loss in one page load (DOM-only by design), so more would end the soak.
  if (index >= 6 && counts.contextLosses < Math.min(3, 1 + Math.floor(((Date.now() - started) / durationMs) * 3))) {
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
    await until("lost", async () => (await render()).renderer.status === "context-lost");
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await until("restored", async () => (await render()).director.activeId === ASSETS);
    counts.contextLosses += 1;
  }
  counts.cycles += 1;
}

let backend = null;
try {
  await page.goto("http://127.0.0.1:4318/__asset-lab/assets?transition=1&holdMs=300");
  await until("ready", async () => (await render())?.director?.activeId === ASSETS && Boolean(await page.evaluate(() => window.__ZERO_TO_QUALITY__)));
  backend = (await render()).backend;
  console.log(JSON.stringify(backend));
  if (hardware && /SwiftShader|Basic Render/i.test(backend.renderer)) throw new Error("software renderer in hardware mode");
  for (let index = 0; index < 8; index += 1) await cycle(index); // warm-up: every operation at least once, one context loss
  await measure("warmed baseline");
  const marks = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].filter((mark) => mark < Number(minutes));
  let index = 8;
  while (Date.now() - started < durationMs) {
    await cycle(index);
    index += 1;
    if (marks.length && Date.now() - started >= marks[0] * 60_000) {
      const row = await measure(`${marks.shift()} min`);
      if (row.gpu && row.gpu.temperatureC >= 88) throw new Error(`stopped for safety: GPU ${row.gpu.temperatureC} °C`);
    }
  }
  await measure("end");
  // Final cleanup: no scene, no lease, nothing running, nothing rendering.
  await page.getByRole("link", { name: "Work archive (no scene)" }).click();
  await until("no scene", async () => (await render()).director.activeId === null);
  await assets("evictUnused");
  await page.waitForTimeout(2000);
  await cdp.send("HeapProfiler.collectGarbage");
  const frames = (await render()).counters.frames;
  await page.waitForTimeout(5000);
  const r = await render();
  const a = await assets("snapshot");
  const m = await stats();
  const { metrics } = await cdp.send("Performance.getMetrics");
  snapshots.push({ label: "after cleanup", minute: +((Date.now() - started) / 60_000).toFixed(1), idleFramesIn5s: r.counters.frames - frames, heapMB: +(metrics.find((item) => item.name === "JSHeapUsedSize").value / 1048576).toFixed(2), identity: r.identity, geometries: r.memory.geometries, textures: r.memory.textures, programs: r.programs, kinds: Object.fromEntries(Object.entries(a.ledger.kinds).map(([kind, value]) => [kind, value.live])), cacheEntries: a.cache.entries, leases: a.leases, gpuServices: a.gpu.services, timelines: m.activeTimelines, frameSubscribers: m.scheduler.frameSubscribers, processes: await processes(), gpu: await gpu() });
  save("completed");
  console.log("completed", JSON.stringify(counts), JSON.stringify(problems));
} catch (error) {
  save("failed", String(error?.stack ?? error));
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
