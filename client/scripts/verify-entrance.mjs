/* global document, window, getComputedStyle, requestAnimationFrame, innerWidth, sessionStorage, localStorage */
// Focused production-build checks. Run after npm run build. Evidence stays in reports/.
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = await preview({
  preview: {
    host: "127.0.0.1",
    port: 4192,
    strictPort: true,
    headers: { "Cache-Control": "public,max-age=3600" },
  },
});
const browser = await chromium.launch({ channel: "chrome" });
const url = "http://127.0.0.1:4192/";
const folder = "reports/entrance/";
mkdirSync(folder, { recursive: true });
const log = [];
const arrival = '.origin-window[data-playing="false"]';
async function pageFor(width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 720 },
    isMobile: width === 390,
    hasTouch: width === 390,
  });
  page.on("pageerror", (e) => console.error(e));
  await page.addInitScript(() => {
    window.samples = [];
    window.freed = 0;
    window.errors = [];
    window.addEventListener("error", (e) => window.errors.push(e.message));
    const gl = window.WebGL2RenderingContext?.prototype;
    if (gl) {
      const remove = gl.deleteBuffer;
      gl.deleteBuffer = function (buffer) {
        window.freed++;
        return remove.call(this, buffer);
      };
    }
    const sample = () => {
      const n = document.querySelector(".origin-percent");
      const s = document.querySelector(".origin-window");
      if (!window.first && document.body)
        window.first = getComputedStyle(
          document.documentElement,
        ).backgroundColor;
      if (s)
        window.samples.push([
          performance.now(),
          Number(n?.dataset.actual ?? 0),
          Number(n?.dataset.visual ?? 0),
          n ? +n.firstElementChild.textContent : -1,
          s.dataset.playing === "false",
          window.freed,
        ]);
      if (!s || s.dataset.playing !== "false") requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  return page;
}
async function finish(page) {
  await page.waitForSelector(arrival, { timeout: 50000 });
  await page.waitForTimeout(200);
  return page.evaluate(() => ({
    trace: window.samples,
    errors: window.errors,
    first: window.first,
    freed: window.freed,
    canvases: document.querySelectorAll("canvas").length,
    dpr: document.querySelector(".scene-canvas")?.width / innerWidth,
    cache: performance
      .getEntriesByType("resource")
      .filter(
        (r) =>
          r.name.includes("/assets/") &&
          r.transferSize === 0 &&
          r.decodedBodySize > 0,
      ).length,
  }));
}
try {
  for (const w of [1280, 390])
    for (const [name, rate, latency] of [
      ["fast", -1, 0],
      ["normal", 550000, 40],
      ["slow", 240000, 90],
    ]) {
      const p = await pageFor(w);
      const cdp = await p.context().newCDPSession(p);
      await cdp.send("Network.enable");
      if (rate > 0) {
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency,
          downloadThroughput: rate,
          uploadThroughput: 1000000,
        });
      } else {
        await p.goto(url);
        await p.locator(".origin-skip").click();
        await finish(p);
        await p.evaluate(() => sessionStorage.clear());
      }
      await p.goto(url, { waitUntil: "domcontentloaded" });
      const id = w + "-" + name;
      for (const [stage, test] of [
        [
          "orbit",
          () =>
            +document.querySelector(".origin-percent")?.dataset.visual >= 0.74,
        ],
        [
          "paper",
          () =>
            +document.querySelector(".origin-percent")?.dataset.visual >= 0.972,
        ],
        ["corridor", () => !document.querySelector(".origin-percent")],
      ]) {
        await p.waitForFunction(test, null, { timeout: 45000 });
        if (stage === "corridor") await p.waitForTimeout(1150);
        await p.screenshot({ path: folder + id + "-" + stage + ".png" });
      }
      const { trace, ...meta } = await finish(p);
      await p.screenshot({ path: folder + id + "-arrival.png" });
      writeFileSync(folder + id + ".json", JSON.stringify(trace));
      const handoff = trace.find((row) => row[3] === -1);
      const elapsed = trace.at(-1)[0] - handoff[0];
      const visible = trace.filter((x) => x[3] >= 0);
      const step = Math.max(
        ...visible.map((row, i) => row[2] - (visible[i - 1]?.[2] || 0)),
      );
      const result = {
        id,
        ...meta,
        step,
        handoff: Math.round(handoff[0]),
        corridor: Math.round(elapsed),
        ready: Math.round(visible.find((x) => x[1] === 1)?.[0]),
      };
      console.log(result);
      log.push(result);
      assert.equal(meta.first, "rgb(8, 9, 13)");
      assert.deepEqual(meta.errors, []);
      assert.equal(meta.canvases, 1);
      assert(meta.freed > handoff[5]);
      assert(Math.abs(elapsed - 3500) < 250);
      assert(
        visible.every(
          (v, i) =>
            v[2] <= v[1] + 1e-8 &&
            v[2] >= (visible[i - 1]?.[2] || 0) &&
            Math.floor(100 * v[2] + 1e-8) === v[3],
        ),
      );
      assert(step < 0.035 && visible.at(-1)[2] > 0.99);
      if (rate === -1) {
        assert(meta.cache >= 6);
        await p.reload();
        const repeat = await finish(p);
        assert(repeat.trace.every((x) => x[3] !== -1 || x[4]));
      }
      await p.close();
    }
  const p = await pageFor(1280);
  await p.route("**/dusk-*.webp", (r) => r.abort());
  await p.goto(url);
  await p.waitForSelector("[role=alert] button");
  await p.unrouteAll();
  await p.getByText("Retry", { exact: true }).click();
  await p.locator(".origin-skip").click();
  await finish(p);
  const loss = await p.evaluate(() => {
    const ext = document
      .querySelector(".scene-canvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    if (!ext) return false;
    window.restore = () => ext.restoreContext();
    ext.loseContext();
    return true;
  });
  assert(loss);
  await p.waitForSelector(".hero-inner");
  await p.evaluate(() => window.restore());
  await finish(p);
  await p.evaluate(() => sessionStorage.clear());
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.reload();
  const reduced = await finish(p);
  assert(reduced.trace.every((x) => x[3] !== -1 || x[4]));
  await p.close();
  const fallback = await pageFor(390);
  await fallback.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await fallback.goto(url);
  await fallback.waitForSelector(".hero-inner");
  assert.equal(await fallback.locator("canvas").count(), 0);
  await fallback.close();
  for (const tier of ["ultra", "lite"]) {
    const page = await pageFor(1280);
    await page.addInitScript((t) => {
      localStorage.setItem("zero-to.experience.quality.v1", t);
      sessionStorage.setItem("zero-to:00a:seen", "yes");
    }, tier);
    await page.goto(url);
    const result = await finish(page);
    console.log(tier, result.dpr);
    log.push({ tier, dpr: result.dpr });
    await page.close();
  }
  assert(log.at(-2).dpr > log.at(-1).dpr);
  writeFileSync(folder + "summary.json", JSON.stringify(log, null, 2));
  console.log(
    "PASS: six live loads, cache, session, skip, retry, reduced motion, context loss/restore, DOM fallback, disposal and quality",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
