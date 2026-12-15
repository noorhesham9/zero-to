// Phase 02.6 — compatibility smoke in the INSTALLED stock Firefox (manual tool, no download).
//   node tests/e2e/compat/firefox-smoke.mjs <output directory> [--headed]
// Needs: production build on 127.0.0.1:4317 and diagnostics build on 127.0.0.1:4318.
// Playwright 1.66 cannot open a page in this Firefox version, so the script speaks WebDriver BiDi
// itself. It uses a temporary profile (never the owner's), and an intercept answers the contact
// endpoint and fails every other non-local request, so nothing leaves the machine.
// FOUNDATION TECHNICAL VALIDATION — NOT FINAL ZERO-TO V3 ART DIRECTION.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const out = process.argv[2] ?? "firefox-smoke";
const headed = process.argv.includes("--headed");
const FIREFOX = process.env.ZT_FIREFOX ?? "C:/Program Files/Mozilla Firefox/firefox.exe";
const SITE = "http://127.0.0.1:4317";
const LAB = "http://127.0.0.1:4318";
const PORT = 9227;
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(path.join(tmpdir(), "zt-firefox-"));
const firefox = spawn(FIREFOX, [...(headed ? [] : ["--headless"]), "--no-remote", "--profile", profile, "--width", "1280", "--height", "720", `--remote-debugging-port=${PORT}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let socket;
for (let attempt = 0; attempt < 60 && !socket; attempt += 1) {
  await sleep(500);
  socket = await new Promise((resolve) => {
    const candidate = new WebSocket(`ws://127.0.0.1:${PORT}/session`);
    candidate.onopen = () => resolve(candidate);
    candidate.onerror = () => resolve(null);
  });
}
if (!socket) throw new Error("Firefox did not open its BiDi port");
let nextId = 1;
const waiting = new Map();
const contactCalls = [];
const blocked = [];
const errors = [];
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    return message.type === "error" ? reject(new Error(`${message.error}: ${message.message}`)) : resolve(message.result);
  }
  if (message.method === "log.entryAdded" && message.params.level === "error") errors.push(String(message.params.text).slice(0, 300));
  if (message.method === "network.beforeRequestSent" && message.params.isBlocked) void intercept(message.params);
};
async function intercept({ request }) {
  const { url, method, request: id } = request;
  if (/^(http:\/\/127\.0\.0\.1:(4317|4318)\/|data:|blob:|about:)/.test(url)) return send("network.continueRequest", { request: id }).catch(() => {});
  if (/\/Api\/v1\/sendMessage$/.test(url)) {
    const headers = [["access-control-allow-origin", SITE], ["access-control-allow-headers", "content-type"], ["access-control-allow-methods", "POST,OPTIONS"], ["content-type", "application/json"]].map(([name, value]) => ({ name, value: { type: "string", value } }));
    if (method === "POST") contactCalls.push(url);
    return send("network.provideResponse", { request: id, statusCode: method === "POST" ? 201 : 204, reasonPhrase: "Mocked", headers, body: { type: "string", value: method === "POST" ? '{"status":"success","message":"mocked"}' : "" } });
  }
  blocked.push(`${method} ${url}`);
  return send("network.failRequest", { request: id }).catch(() => {});
}

const session = await send("session.new", { capabilities: {} });
await send("session.subscribe", { events: ["log.entryAdded", "network.beforeRequestSent"] });
await send("network.addIntercept", { phases: ["beforeRequestSent"] });
const context = (await send("browsingContext.getTree")).contexts[0].context;
await send("browsingContext.setViewport", { context, viewport: { width: 1280, height: 720 } }).catch(() => {});
// The short pause lets React run its mount effects: BiDi can click within a millisecond of the first
// commit, which no visitor can do.
const goto = async (url) => {
  await send("browsingContext.navigate", { context, url, wait: "complete" });
  await sleep(250);
};
async function js(expression) {
  const result = await send("script.evaluate", { expression: `(async () => JSON.stringify(await (${expression})))()`, target: { context }, awaitPromise: true });
  if (result.type === "exception") throw new Error(result.exceptionDetails.text);
  return result.result.value === undefined ? undefined : JSON.parse(result.result.value);
}
const until = async (label, expression, timeout = 20_000) => {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await js(expression).catch((error) => String(error));
    if (last === true) return;
    await sleep(100);
  }
  throw new Error(`timeout: ${label} (last ${JSON.stringify(last)})`);
};
const key = (type, value) => send("input.performActions", { context, actions: [{ type: "key", id: "keyboard", actions: [{ type, value }] }] });
const pointer = (actions) => send("input.performActions", { context, actions: [{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions }] });
const center = (selector) => js(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(); return [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)]; })()`);
const shot = async (name) => {
  const { data } = await send("browsingContext.captureScreenshot", { context, format: { type: "image/jpeg", quality: 0.8 } });
  writeFileSync(path.join(out, name), Buffer.from(data, "base64"));
};
const results = [];
const check = async (name, run) => {
  const before = errors.length;
  try {
    const detail = await run();
    results.push({ name, status: "PASS", detail: detail ?? null, consoleErrors: errors.slice(before) });
  } catch (error) {
    results.push({ name, status: "FAIL", detail: String(error.message ?? error), consoleErrors: errors.slice(before) });
    await shot(`fail-${results.length}.jpg`).catch(() => {});
  }
  console.log(results.at(-1).status, name, results.at(-1).status === "FAIL" ? results.at(-1).detail : "");
};
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};
const button = (name, scope = "document") => `[...${scope}.querySelectorAll("button, a")].find((e) => [e.getAttribute("aria-label"), e.textContent].some((text) => text?.trim().match(${name})))`;
const scene = (id) => `window.__ZERO_TO_RENDERING__?.snapshot()?.director?.activeId === "${id}"`;
const holdState = (mode) => `window.__ZERO_TO_MOTION__.labs["hold-${mode}"].state()`;

// ---- public website ---------------------------------------------------------------------------
for (const route of ["/", "/work", "/work/royal-tower", "/work/aghnam-aldera", "/work/efreshha-w-farfeshha", "/work/monstel", "/does-not-exist"]) {
  await check(`public ${route}`, async () => {
    await goto(SITE + route);
    const facts = await js(`({ title: document.title, h1: document.querySelectorAll("h1").length, main: document.querySelectorAll("main").length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, canvas: document.querySelectorAll("canvas").length })`);
    assert(facts.h1 === 1 && facts.main === 1, `landmarks ${JSON.stringify(facts)}`);
    assert(facts.overflow <= 0, `horizontal overflow ${facts.overflow}`);
    assert(facts.canvas === 0, "unexpected canvas");
    return facts;
  });
}
await check("history: client navigation, Back, Forward, deep-link reload", async () => {
  await goto(`${SITE}/work`);
  await js(`document.querySelector('a[href="/work/monstel"]').click()`);
  await until("project", `location.pathname === "/work/monstel"`);
  await js("history.back()");
  await until("back", `location.pathname === "/work"`);
  await js("history.forward()");
  await until("forward", `location.pathname === "/work/monstel"`);
  await send("browsingContext.reload", { context, wait: "complete" });
  assert((await js(`document.querySelectorAll("h1").length`)) === 1, "reload");
});
await check("showreel opens and closes", async () => {
  await goto(`${SITE}/`);
  await js(`${button("/Play showreel$/")}.click()`);
  await until("dialog", `Boolean(document.querySelector("dialog[open] video, [role=dialog] video"))`);
  await js(`${button("/^Close showreel/")}.click()`);
  await until("closed", `!document.querySelector("dialog[open] video, [role=dialog] video")`);
});
await check("contact form (MOCKED response; nothing is sent)", async () => {
  await goto(`${SITE}/#contact`);
  const type = async (selector, text) => {
    await js(`document.querySelector(${JSON.stringify(selector)}).focus()`);
    await send("input.performActions", { context, actions: [{ type: "key", id: "keyboard", actions: [...text].flatMap((value) => [{ type: "keyDown", value }, { type: "keyUp", value }]) }] });
  };
  await type("#contact form [name=name]", "Test Visitor");
  await type("#contact form [name=email]", "visitor@example.test");
  await type("#contact form textarea", "Synthetic message from an automated frontend test.");
  await js(`document.querySelector("#contact form button[type=submit]").click()`);
  await until("status", `/Message sent/.test(document.querySelector("#contact form [role=status]")?.textContent ?? "")`);
  assert(contactCalls.length === 1, `calls ${contactCalls.length}`);
});
await check("mobile menu at 390 px opens as a dialog and closes with Escape", async () => {
  await send("browsingContext.setViewport", { context, viewport: { width: 390, height: 844 } });
  try {
  await goto(`${SITE}/`);
  await js(`${button("/^Menu/i")}.click()`);
  await until("menu", `Boolean(document.querySelector("dialog#site-menu:modal"))`);
  await shot("ff-menu-390.jpg");
  await key("keyDown", "\uE00C");
  await key("keyUp", "\uE00C");
  await until("closed", `!document.querySelector("dialog#site-menu:modal")`);
  assert((await js("document.documentElement.scrollWidth - document.documentElement.clientWidth")) <= 0, "overflow");
  } finally {
    await send("browsingContext.setViewport", { context, viewport: { width: 1280, height: 720 } });
  }
});
await goto(`${SITE}/`);
await shot("ff-home.jpg");

// ---- rendering diagnostics --------------------------------------------------------------------
await check("shared canvas, capability detection, GLB + glTF + KTX2 + HDR", async () => {
  await goto(`${LAB}/__asset-lab/assets`);
  await until("scene", scene("diagnostic/assets"), 40_000);
  await js(`window.__ZERO_TO_QUALITY__.setPreference("high")`);
  await until("environment", `window.__ZERO_TO_ASSETS__.scene()?.environment === "applied" && window.__ZERO_TO_ASSETS__.scene()?.markerVariant === "high"`, 30_000);
  const facts = await js(`(() => { const s = window.__ZERO_TO_RENDERING__.snapshot(); const k = window.__ZERO_TO_ASSETS__.snapshot().entries.find((e) => e.id === "diag/pattern-ktx2"); return { backend: s.backend, identity: s.identity, cadence: s.cadenceProbe, ktx2: k.facts, pixel: window.__ZERO_TO_RENDERING__.sample(0.5, 0.5), canvases: document.querySelectorAll("canvas").length }; })()`);
  assert(facts.canvases === 1, `canvases ${facts.canvases}`);
  assert(facts.pixel[3] > 100, `cube not drawn: ${facts.pixel}`);
  await shot("ff-assets.jpg");
  return facts;
});
await check("quality tiers keep the renderer; the preference persists across a reload", async () => {
  const before = await js("window.__ZERO_TO_RENDERING__.snapshot().identity");
  for (const [tier, variant] of [["ultra", "ultra"], ["lite", "lite-poster"], ["balanced", "balanced"]]) {
    await js(`window.__ZERO_TO_QUALITY__.setPreference("${tier}")`);
    await until(tier, `window.__ZERO_TO_ASSETS__.scene()?.markerVariant === "${variant}"`);
  }
  assert(JSON.stringify(await js("window.__ZERO_TO_RENDERING__.snapshot().identity")) === JSON.stringify(before), "renderer recreated");
  await send("browsingContext.reload", { context, wait: "complete" });
  await until("scene", scene("diagnostic/assets"), 40_000);
  assert((await js("window.__ZERO_TO_QUALITY__.snapshot().preference")) === "balanced", "preference lost");
});
await check("hybrid composition: CSS mask, GSAP forward and reverse on every frame", async () => {
  await goto(`${LAB}/__asset-lab/integrated?transition=1`);
  await until("scene", scene("diagnostic/asset-composition"), 40_000);
  await until("hybrid", `window.__ZERO_TO_MOTION__.labs.composition.mode() === "hybrid"`);
  await js(`document.querySelector(".hc-section").scrollIntoView({ block: "start" })`);
  const rate = await js(`new Promise((resolve) => { const c = window.__ZERO_TO_MOTION__.labs.composition; const f = () => window.__ZERO_TO_RENDERING__.snapshot().counters.frames; c.seek(0); setTimeout(() => { c.forward(); const a = f(); let last = c.value(), changes = 0, peak = 0; const t = () => { const v = c.value(); if (v !== last) changes += 1; last = v; peak = Math.max(peak, v); if (v >= 1) resolve({ changes, rendered: f() - a, peak }); else requestAnimationFrame(t); }; requestAnimationFrame(t); }, 300); })`);
  assert(rate.rendered >= rate.changes - 3, `3D frames ${rate.rendered} < progress changes ${rate.changes}`);
  await js(`window.__ZERO_TO_MOTION__.labs.composition.reverse()`);
  await until("mid", `window.__ZERO_TO_MOTION__.labs.composition.value() < 0.6`);
  const mask = await js("window.__ZERO_TO_MOTION__.labs.composition.segments().mask");
  assert(mask && mask !== "none", `mask ${mask}`);
  await shot("ff-composition.jpg");
  return rate;
});
await check("native scroll drives ScrollTrigger progress", async () => {
  await js(`window.__ZERO_TO_MOTION__.labs.scroll ? true : false`);
  const start = await js(`window.__ZERO_TO_MOTION__.labs.scroll.value()`);
  await pointer([{ type: "pointerMove", x: 640, y: 400 }]);
  for (let index = 0; index < 60 && (await js(`window.__ZERO_TO_MOTION__.labs.scroll.value()`)) < 0.5; index += 1) {
    await send("input.performActions", { context, actions: [{ type: "wheel", id: "wheel", actions: [{ type: "scroll", x: 640, y: 400, deltaX: 0, deltaY: 300 }] }] });
    await sleep(60);
  }
  const end = await js(`window.__ZERO_TO_MOTION__.labs.scroll.value()`);
  assert(end > start && end >= 0.5, `progress ${start} → ${end}`);
  return { start, end };
});
await check("keyboard and mouse holds: create persists, decode and transform restore", async () => {
  await js(`document.querySelector('[data-hold-card="create"] .hold-control').focus()`);
  await key("keyDown", "\uE007");
  await until("completed", `${holdState("create")} === "completed"`);
  await key("keyUp", "\uE007");
  await sleep(700);
  assert((await js(holdState("create"))) === "completed", "create restored");
  for (const mode of ["decode", "transform"]) {
    const [x, y] = await center(`[data-hold-card="${mode}"] .hold-control`);
    await pointer([{ type: "pointerMove", x, y }, { type: "pointerDown", button: 0 }]);
    await until(`${mode} active`, `${holdState(mode)} === "active"`);
    await pointer([{ type: "pointerUp", button: 0 }]);
    await until(`${mode} idle`, `${holdState(mode)} === "idle"`);
  }
});
await check("context loss: readable DOM composition, restoration without invalid deletes", async () => {
  const before = await js("window.__ZERO_TO_RENDERING__.snapshot().identity");
  const supported = await js(`Boolean(document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context"))`);
  assert(supported, "WEBGL_lose_context unavailable");
  await js(`(window.__ZERO_TO_RENDERING__.loseContext(), true)`);
  await until("dom-only", `window.__ZERO_TO_MOTION__.labs.composition.mode() === "dom-only"`);
  await js(`document.querySelector(".hc-section").scrollIntoView({ block: "start" })`);
  await shot("ff-context-loss.jpg");
  await js(`(window.__ZERO_TO_RENDERING__.restoreContext(), true)`);
  await until("restored", scene("diagnostic/asset-composition"), 30_000);
  assert(JSON.stringify(await js("window.__ZERO_TO_RENDERING__.snapshot().identity")) === JSON.stringify(before), "identity changed");
});
await check("DOM-only lab works without a scene", async () => {
  await goto(`${LAB}/__asset-lab/dom`);
  await until("page", `Boolean(document.querySelector("h1"))`);
  assert((await js(`window.__ZERO_TO_RENDERING__?.snapshot()?.director?.activeId ?? null`)) === null, "unexpected scene");
});

const report = { browser: session.capabilities.browserName, version: session.capabilities.browserVersion, headed, note: "Installed stock Firefox, temporary profile, WebDriver BiDi; contact responses mocked.", results, blockedExternal: blocked, contactCalls: contactCalls.length };
writeFileSync(path.join(out, "firefox-smoke.json"), `${JSON.stringify(report, null, 2)}\n`);
const failed = results.filter((item) => item.status === "FAIL").length;
console.log(`${results.length - failed} passed, ${failed} failed; external requests blocked: ${blocked.length}`);
await send("browser.close").catch(() => {});
firefox.kill();
await sleep(1500);
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
process.exit(failed ? 1 : 0);
