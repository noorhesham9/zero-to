/* global document, window, scrollTo, scrollY, innerHeight, HTMLMediaElement, WebGL2RenderingContext, HTMLCanvasElement, sessionStorage, createImageBitmap, OffscreenCanvas */
// Checks of the integrated opening journey on a real GPU: continuity, interruption, navigation,
// recovery, disposal and access. Run after npm run build. Evidence stays in reports/.
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const port = Number(process.env.PORT ?? 4193);
const server = await preview({ preview: { host: "127.0.0.1", port, strictPort: true } });
const url = `http://127.0.0.1:${port}/`;
const folder = "reports/journey/";
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const only = process.argv[2];
const log = {};

// places on the scroll, as shares of the journey (journey/route.js)
const SPAN = 4.21;
const at = { hero: 0, book: 0.34 / SPAN, page: 0.62 / SPAN, billboard: 0.925 / SPAN, street: 1.36 / SPAN, gym: 1.922 / SPAN, farm: 2.562 / SPAN, solarium: 3.202 / SPAN, interior: 3.842 / SPAN, end: 1 };

async function open({ width = 1440, height = 900, touch = false, reduced = false, path = "", settle = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  page.problems = [];
  page.on("pageerror", (e) => page.problems.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && page.problems.push("console: " + m.text()));
  await page.addInitScript(() => {
    sessionStorage.setItem("zero-to:00a:seen", "yes");
    const count = (window.live = { contexts: 0, Texture: 0, Buffer: 0, Framebuffer: 0, Program: 0, videos: new Set() });
    const get = HTMLCanvasElement.prototype.getContext;
    const known = new Set();
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      const made = get.call(this, kind, ...rest);
      if (/webgl/.test(kind) && made && !known.has(made)) {
        known.add(made);
        count.contexts++;
      }
      return made;
    };
    for (const kind of ["Texture", "Buffer", "Framebuffer", "Program"]) {
      const proto = WebGL2RenderingContext.prototype;
      const create = proto["create" + kind];
      const remove = proto["delete" + kind];
      proto["create" + kind] = function () {
        count[kind]++;
        return create.call(this);
      };
      proto["delete" + kind] = function (o) {
        if (o) count[kind]--;
        return remove.call(this, o);
      };
    }
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      count.videos.add(this);
      return play.call(this);
    };
  });
  await page.goto(url + path);
  await arrived(page);
  if (settle) await page.waitForTimeout(3500); // the book binds and warms behind the hero
  return page;
}
const arrived = (page) => page.waitForSelector('.origin-window[data-arrived="true"]', { timeout: 60000 });
const place = (page) => page.evaluate(() => scrollY / (document.querySelector(".origin-window").offsetHeight - innerHeight));
const go = async (page, u, wait = 350) => {
  await page.evaluate((u) => scrollTo(0, u * (document.querySelector(".origin-window").offsetHeight - innerHeight)), u);
  await page.waitForTimeout(wait);
};
const shot = async (page, name) => {
  const data = await page.screenshot({ type: "png", scale: "css" });
  if (name) writeFileSync(folder + name + ".png", data);
  return data;
};
const tool = await browser.newPage();
/** Mean brightness of each picture, and the mean difference to the first. */
const measure = (list, type = "png") =>
  tool.evaluate(
    async ([list, type]) => {
      let first;
      const out = [];
      for (const s of list) {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/${type};base64,` + s)).blob());
        const c = new OffscreenCanvas(160, 100).getContext("2d", { willReadFrequently: true });
        c.drawImage(bitmap, 0, 0, 160, 100);
        const { data } = c.getImageData(0, 0, 160, 100);
        first ??= data;
        let light = 0,
          diff = 0;
        for (let i = 0; i < data.length; i += 4)
          for (let j = 0; j < 3; j++) {
            light += data[i + j];
            diff += Math.abs(data[i + j] - first[i + j]);
          }
        out.push([light / 48000, diff / 48000]);
      }
      return out;
    },
    [list.map((b) => (typeof b === "string" ? b : b.toString("base64"))), type],
  );
const clean = (page) => assert.deepEqual(page.problems, []);

const checks = {
  // Every painted frame there and back: nothing black. The street lamps and signs flicker as they
  // strike and go out (journey/visits.js, street.js), so quick changes of light are only counted;
  // the approved prototype shows 26 on the same ride.
  async sweep() {
    const page = await open();
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    cdp.on("Page.screencastFrame", (f) => {
      frames.push(f.data);
      cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 50, maxWidth: 320, maxHeight: 200 });
    const pace = await page.evaluate(async () => {
      const max = document.querySelector(".origin-window").offsetHeight - innerHeight;
      const next = () => new Promise(window.requestAnimationFrame);
      const worst = [];
      for (const back of [false, true]) {
        const t0 = await next();
        let last = t0,
          slow = 0,
          n = 0;
        while (last - t0 < 14000) {
          const t = await next();
          slow = Math.max(slow, t - last);
          last = t;
          n++;
          const u = Math.min(1, (t - t0) / 14000);
          scrollTo(0, max * (back ? 1 - u : u));
        }
        worst.push({ fps: Math.round((n / 14) * 10) / 10, slowest: Math.round(slow) });
      }
      return worst;
    });
    await cdp.send("Page.stopScreencast");
    const light = (await measure(frames, "jpeg")).map((x) => x[0]);
    writeFileSync(folder + "light.json", JSON.stringify(light.map((v) => +v.toFixed(1))));
    const flashes = light.filter((v, i) => i && i < light.length - 1 && (v - light[i - 1]) * (v - light[i + 1]) > 0 && Math.min(Math.abs(v - light[i - 1]), Math.abs(v - light[i + 1])) > 9);
    log.sweep = { frames: frames.length, darkest: Math.min(...light).toFixed(1), flickers: flashes.length, forward: pace[0], back: pace[1] };
    assert(Math.min(...light) > 3, "a black frame");
    assert(flashes.length <= 30);
    clean(page);
    await page.context().close();
  },
  async interruptions() {
    const page = await open();
    // forty jumps in random places, then the same place twice by different ways
    await page.evaluate(async () => {
      const max = document.querySelector(".origin-window").offsetHeight - innerHeight;
      for (let i = 0; i < 40; i++) {
        scrollTo(0, max * ((i * 0.618034) % 1));
        await new Promise((r) => window.setTimeout(r, 60));
      }
    });
    await go(page, at.interior, 900);
    const one = await shot(page, "rapid-interior");
    // a ride can be taken back by hand at any time
    await go(page, 0, 700);
    await page.getByRole("button", { name: "Scroll", exact: true }).click();
    await page.waitForTimeout(1200);
    const riding = await place(page);
    await page.mouse.move(700, 500);
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(300);
    const held = await place(page);
    await page.waitForTimeout(700);
    const still = await place(page);
    await go(page, at.interior, 900);
    const two = await shot(page);
    const [, [, apart]] = await measure([one, two]);
    log.interruptions = { riding, held, still, apart };
    assert(riding > 0.01 && Math.abs(still - held) < 0.004);
    assert(apart < 3, "the same place looks different");
    // leaving in the middle of a ride, and coming back
    await go(page, 0, 700);
    await page.getByRole("button", { name: "Scroll", exact: true }).click();
    await page.waitForTimeout(500);
    await page.getByRole("link", { name: "ABOUT", exact: true }).click();
    await page.waitForTimeout(500);
    assert(await page.locator("#about").evaluate((n) => Math.abs(n.getBoundingClientRect().top) < 200));
    assert(await page.locator(".site-header").isVisible());
    assert(await page.locator(".journey-hud").evaluate((n) => n.hasAttribute("inert")));
    await page.goBack();
    await page.waitForTimeout(700);
    clean(page);
    await page.context().close();
  },
  async stops() {
    const page = await open();
    // the button leads from each place to the next, and out of the last one to the work
    const seen = [];
    for (const from of ["interior", "end"]) {
      await go(page, at[from], 500);
      await page.getByRole("button", { name: "Scroll", exact: true }).click();
      await page.waitForTimeout(from === "end" ? 500 : 7500);
      seen.push(await place(page));
    }
    log.stops = { seen };
    assert(seen[0] > 0.985);
    assert(await page.locator("#work").evaluate((n) => Math.abs(n.getBoundingClientRect().top) < 200));
    assert(await page.locator(".site-header").isVisible());
    clean(page);
    await page.context().close();
  },
  async billboards() {
    const page = await open();
    await go(page, at.street, 900);
    const street = await shot(page, "street");
    // by hand, from the street: the gym's billboard on the left
    await page.mouse.click(260, 380);
    await page.waitForTimeout(6800);
    const inside = await shot(page, "gym-by-hand");
    const held = await place(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(4300);
    const back = await shot(page, "street-again");
    // and from the menu, with the keyboard
    await page.getByRole("button", { name: "Open menu" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Solarium" }).focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(7200);
    const menu = await shot(page, "solarium-by-menu");
    const r = await measure([street, inside, back, menu]);
    log.billboards = { place: held, opened: r[1][1], returned: r[2][1], menu: r[3][1] };
    assert(r[1][1] > 15 && r[2][1] < 12 && /* people have walked on */ r[3][1] > 15);
    assert(Math.abs(held - at.street) < 0.002);
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(4300);
    clean(page);
    await page.context().close();
  },
  // Leaving the homepage frees the journey; coming back builds it again, in the same renderer.
  async visits() {
    const page = await open();
    const counts = [];
    const read = () => page.evaluate(() => { const l = window.live; return { contexts: l.contexts, canvases: document.querySelectorAll("canvas").length, textures: l.Texture, buffers: l.Buffer, framebuffers: l.Framebuffer, programs: l.Program }; });
    for (let i = 0; i < 4; i++) {
      await go(page, [at.gym, at.solarium, at.book, at.street][i], 500);
      const full = await read();
      await page.evaluate(() => scrollTo(0, document.querySelector("#about").offsetTop));
      await page.locator(".site-header").getByRole("link", { name: "WORK", exact: true }).click();
      await page.waitForURL("**/work");
      await page.waitForTimeout(900);
      const empty = await read();
      counts.push({ full, empty });
      await page.getByRole("link", { name: "Zero To home" }).click();
      await arrived(page);
      await page.waitForTimeout(i === 3 ? 500 : 3000);
    }
    log.visits = counts;
    assert(counts.every((c) => c.full.contexts === 1 && c.full.canvases === 1));
    for (const kind of ["textures", "buffers", "framebuffers", "programs"]) {
      assert(counts[3].empty[kind] <= counts[1].empty[kind], kind + " grow with visits");
      if (kind !== "framebuffers") assert(counts[3].empty[kind] < counts[3].full[kind] * 0.5, kind + " are not released");
    }
    clean(page);
    await page.context().close();
  },
  // A visit cut short while everything is still loading.
  async cancelled() {
    const page = await open({ settle: false });
    for (const wait of [0, 150, 400, 900]) {
      await page.getByRole("link", { name: "ABOUT", exact: true }).click();
      await page.locator(".site-header").getByRole("link", { name: "WORK", exact: true }).click();
      await page.waitForURL("**/work");
      await page.getByRole("link", { name: "Zero To home" }).click();
      await page.waitForTimeout(wait);
      await page.goBack();
      await page.waitForTimeout(100);
      await page.goForward();
      await arrived(page);
    }
    await page.waitForTimeout(3000);
    await go(page, at.farm, 600);
    const [[light]] = await measure([await shot(page, "after-cancelled-visits")]);
    log.cancelled = { light };
    assert(light > 20);
    clean(page);
    await page.context().close();
  },
  async recovery() {
    const page = await open();
    await go(page, at.farm, 700);
    const before = await shot(page);
    await page.evaluate(() => {
      const ext = document.querySelector(".scene-canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
      window.restore = () => ext.restoreContext();
      ext.loseContext();
    });
    await page.waitForSelector(".hero-inner");
    const lost = await place(page);
    await page.waitForTimeout(600);
    await page.evaluate(() => window.restore());
    await arrived(page);
    await page.waitForTimeout(3500);
    const [, [, apart]] = await measure([before, await shot(page, "recovered-farm")]);
    log.recovery = { lost, after: await place(page), apart };
    assert(Math.abs(log.recovery.after - at.farm) < 0.002 && apart < 4);
    const other = page.problems.filter((p) => !/context/i.test(p));
    assert.deepEqual(other, []);
    await page.context().close();
  },
  async resize() {
    const page = await open();
    await go(page, at.solarium, 700);
    const before = await shot(page);
    for (const [width, height] of [[820, 1180], [390, 844], [2560, 1080], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(1600);
    }
    await page.waitForTimeout(1500);
    const [, [, apart]] = await measure([before, await shot(page, "resized-back")]);
    log.resize = { place: await place(page), apart };
    assert(Math.abs(log.resize.place - at.solarium) < 0.003 && apart < 4);
    clean(page);
    // a reload in the middle comes back to the same place
    await page.reload();
    await arrived(page);
    await page.waitForTimeout(1500);
    log.resize.reloaded = await place(page);
    assert(Math.abs(log.resize.reloaded - at.solarium) < 0.003);
    await page.context().close();
  },
  async hero() {
    const page = await open();
    const videos = () => page.evaluate(() => [...window.live.videos].map((v) => !v.paused));
    assert.deepEqual(await videos(), [true]);
    // the front ribbon: hover, drag, release with momentum
    const x = 760;
    let y = 0;
    for (let i = 380; i < 620 && !y; i += 8) {
      await page.mouse.move(x, i);
      if ((await page.locator(".origin-surface").evaluate((n) => n.style.cursor)) === "grab") y = i;
    }
    assert(y, "no ribbon under the pointer");
    await page.mouse.move(x, y + 8);
    await page.mouse.down();
    assert.equal(await page.locator(".origin-surface").evaluate((n) => n.style.cursor), "grabbing");
    await page.mouse.move(x + 260, y + 8, { steps: 8 });
    await page.mouse.up();
    // paused by the visitor: the picture stands still
    const pause = async (name) => {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("button", { name }).click();
      await page.mouse.move(5, 5);
      await page.waitForTimeout(2500);
    };
    await pause("Pause motion");
    const a = await shot(page);
    await page.waitForTimeout(700);
    const b = await shot(page);
    await pause("Resume motion");
    const c = await shot(page);
    const r = await measure([a, b, c]);
    const sound = page.getByRole("button", { name: "Ambient sound" });
    await sound.click();
    await page.waitForTimeout(200);
    const on = await sound.getAttribute("aria-pressed");
    await sound.click();
    await go(page, at.street, 500);
    log.hero = { ribbonAt: y, paused: r[1][1], resumed: r[2][1], sound: [on, await sound.getAttribute("aria-pressed")], videoPlayingInStreet: await videos() };
    assert(r[1][1] < 0.05 && r[2][1] > 0.1);
    assert.deepEqual(log.hero.sound, ["true", "false"]);
    assert.deepEqual(log.hero.videoPlayingInStreet, [false]);
    // the menu is a real dialog and gives the focus back
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Open menu");
    clean(page);
    await page.context().close();
  },
  async reduced() {
    const page = await open({ reduced: true });
    const frames = [];
    for (let i = 0; i < 10; i++) {
      await go(page, (i + 0.5) / 10, 400);
      frames.push(await shot(page));
      await page.waitForTimeout(250);
      frames.push(await shot(page));
    }
    const pairs = await Promise.all(Array.from({ length: 10 }, (_, i) => measure([frames[2 * i], frames[2 * i + 1]])));
    const steps = await measure(Array.from({ length: 10 }, (_, i) => frames[2 * i]));
    log.reduced = { moving: Math.max(...pairs.map((p) => p[1][1])), places: steps.map((s) => +s[1].toFixed(1)) };
    assert(log.reduced.moving < 0.05);
    assert(steps.slice(1).every((s) => s[1] > 10));
    clean(page);
    await page.context().close();
  },
  async phone() {
    const page = await open({ width: 390, height: 844, touch: true });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.synthesizeScrollGesture", { x: 200, y: 600, yDistance: -1800, speed: 2500 });
    const swiped = await place(page);
    await page.getByRole("button", { name: "Open menu" }).tap();
    await shot(page, "phone-menu");
    await page.getByRole("button", { name: "Believers Gym" }).tap();
    await page.waitForTimeout(900);
    const gym = await place(page);
    await shot(page, "phone-gym");
    await page.getByRole("button", { name: "Open menu" }).tap();
    await page.getByRole("dialog").getByRole("link", { name: "CONTACT" }).tap();
    await page.waitForTimeout(700);
    assert(await page.locator("#contact").evaluate((n) => Math.abs(n.getBoundingClientRect().top) < 200));
    assert(await page.getByRole("button", { name: "Menu", exact: true }).isVisible());
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    log.phone = { swiped, gym, wide };
    assert(swiped > 0.05 && Math.abs(gym - at.gym) < 0.003 && wide === 390);
    clean(page);
    await page.context().close();
  },
  async hall() {
    const page = await open({ path: "?ending=hall" });
    await go(page, 1, 900);
    const [[light]] = await measure([await shot(page, "hall-end")]);
    log.hall = { light };
    assert(light > 5);
    clean(page);
    await page.context().close();
  },
};
let failed = 0;
try {
  for (const [name, check] of Object.entries(checks)) {
    if (only && !only.split(",").includes(name)) continue;
    const t0 = Date.now();
    try {
      await check();
      console.log("PASS", name, Math.round((Date.now() - t0) / 1000) + "s", JSON.stringify(log[name]));
    } catch (error) {
      failed++;
      console.log("FAIL", name, error.message.slice(0, 900), JSON.stringify(log[name]));
    }
  }
  writeFileSync(folder + `summary${only ? "-" + only.replaceAll(",", "-") : ""}.json`, JSON.stringify(log, null, 2));
} finally {
  await browser.close();
  server.httpServer.close();
}
process.exitCode = failed ? 1 : 0;
