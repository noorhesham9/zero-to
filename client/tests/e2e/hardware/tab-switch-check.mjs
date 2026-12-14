// Phase 02.4 hardware check: real tab switching in an unmodified, installed Google Chrome.
// Usage (diagnostics build served on 127.0.0.1:4318):  node tests/e2e/hardware/tab-switch-check.mjs <chrome.exe> <out.json>
// Starts Chrome with a temporary profile and remote debugging (no GPU flags, no Playwright), opens the
// render lab on continuous Scene B, opens a second tab in front, then switches back, reading the lab's
// diagnostics through the DevTools protocol. Prints and writes a JSON report.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [chromePath, outFile] = process.argv.slice(2);
const PORT = 9333;
const LAB = "http://127.0.0.1:4318/__render-lab/replacement";
const profile = mkdtempSync(join(tmpdir(), "zt-hw-chrome-"));
const chrome = spawn(chromePath, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--window-size=1280,800", LAB], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const call = (path, method = "GET") => fetch(`http://127.0.0.1:${PORT}${path}`, { method });
const json = async (path, method = "GET") => (await call(path, method)).json();

let ws;
let nextId = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
const snap = () => evaluate("JSON.stringify({v: document.visibilityState, s: window.__ZERO_TO_RENDERING__?.snapshot() ?? null})").then((t) => JSON.parse(t));

const report = { chrome: chromePath, startedAt: new Date().toISOString(), steps: [] };
try {
  let target;
  for (let i = 0; i < 50 && !target; i += 1) {
    await sleep(200);
    try { target = (await json("/json")).find((t) => t.type === "page" && t.url.startsWith(LAB)); } catch { /* not up yet */ }
  }
  report.version = (await json("/json/version")).Browser;
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (event) => { const msg = JSON.parse(event.data); pending.get(msg.id)?.(msg); pending.delete(msg.id); });
  let s;
  for (let i = 0; i < 60; i += 1) { s = await snap(); if (s.s?.director?.activeId === "diagnostic/replacement" && s.s.frameloop === "always") break; await sleep(250); }
  report.backend = s.s.backend;
  const rate = async () => { const a = (await snap()).s.counters.frames; await sleep(1000); const b = await snap(); return { visibility: b.v, frameloop: b.s.frameloop, framesPerSecond: b.s.counters.frames - a }; };
  report.steps.push({ name: "lab tab in front (continuous Scene B)", ...(await rate()) });
  const waitVisibility = async (state) => {
    for (let i = 0; i < 40; i += 1) { if ((await snap()).v === state) return true; await sleep(125); }
    return false;
  };
  const other = await json("/json/new?about:blank", "PUT");
  await call(`/json/activate/${other.id}`); // bring the second tab to the front explicitly
  await waitVisibility("hidden");
  await sleep(300);
  report.steps.push({ name: "second tab in front (lab tab in background)", ...(await rate()) });
  await call(`/json/activate/${target.id}`); // plain-text reply
  await waitVisibility("visible");
  await sleep(300);
  report.steps.push({ name: "lab tab in front again", ...(await rate()) });
  await call(`/json/close/${other.id}`);
  const [front, back, again] = report.steps;
  report.pass = front.visibility === "visible" && front.framesPerSecond > 20 && back.visibility === "hidden" && back.frameloop === "never" && back.framesPerSecond <= 1 && again.visibility === "visible" && again.frameloop === "always" && again.framesPerSecond > 20;
} catch (error) {
  report.error = String(error);
  report.pass = false;
} finally {
  ws?.close();
  chrome.kill();
  await sleep(1000);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* profile may still be locked */ }
}
console.log(JSON.stringify(report, null, 2));
if (outFile) writeFileSync(outFile, `${JSON.stringify(report, null, 2)}\n`);
process.exit(report.pass ? 0 : 1);
