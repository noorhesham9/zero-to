import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, motionLog, motionNavigate, renderSnapshot, stats, waitScene } from "./motionHelpers.js";
import { events, fixtures } from "../rendering/renderHelpers.js";

// Phase 02.4 — technical transitions through the real Scene Director, and motion ownership.

test.describe("technical transitions", () => {
  test.beforeEach(async ({ page }) => {
    await gotoMotion(page, "transition-a", { api: "transition", scene: "diagnostic/geometry" });
  });

  test("out → commit → in, with the veil following one progress", async ({ page }) => {
    const opacities = [];
    await motionNavigate(page, "transition-b");
    await expect.poll(async () => (await renderSnapshot(page)).director.transition?.phase ?? null).toBe("out");
    for (let i = 0; i < 6; i += 1) {
      opacities.push(Number(await lab(page, "transition", "veilOpacity")));
      await page.waitForTimeout(60);
    }
    await waitScene(page, "diagnostic/replacement");
    await expect.poll(async () => (await renderSnapshot(page)).director.transition).toBeNull();
    expect(Math.max(...opacities)).toBeGreaterThan(0.3);
    await expect.poll(async () => Number(await lab(page, "transition", "veilOpacity"))).toBe(0);
    const types = (await motionLog(page)).filter((e) => e.owner.startsWith("transition#")).map((e) => e.type);
    expect(types).toEqual(expect.arrayContaining(["transition-started", "transition-committed"]));
    const director = (await events(page)).filter((e) => e.type.startsWith("transition"));
    expect(director.map((e) => e.type)).toEqual(expect.arrayContaining(["transition-start", "transition-end"]));
  });

  test("a newer navigation cancels the older transition; the obsolete scene never commits", async ({ page }) => {
    await fixtures(page, "gate", "prepare", "diagnostic/replacement");
    await motionNavigate(page, "transition-b");
    await expect.poll(() => fixtures(page, "reached", "prepare", "diagnostic/replacement")).toBe(true);
    // The transition lasts 0.9 s: the newer navigation is issued in the page while it runs, because a round
    // trip to the test process can take longer than that on a loaded machine.
    await page.evaluate(() => {
      const links = [...document.querySelectorAll('nav[aria-label="Motion labs"] a')];
      const tick = () => {
        const transition = window.__ZERO_TO_RENDERING__.snapshot().director.transition;
        if (transition?.phase === "out" && transition.toId === "diagnostic/controlled") links.find((link) => link.textContent.trim() === "transition-a").click();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await motionNavigate(page, "transition-c");
    await waitScene(page, "diagnostic/geometry");
    await fixtures(page, "release", "prepare", "diagnostic/replacement");
    await expect.poll(async () => (await events(page)).some((e) => e.type === "discard-late" && e.sceneId === "diagnostic/replacement")).toBe(true);
    const log = await events(page);
    expect(log.filter((e) => e.type === "active").map((e) => e.sceneId)).not.toContain("diagnostic/replacement");
    expect(log.some((e) => e.type === "transition-cancel" || e.type === "cancel")).toBe(true);
    expect((await motionLog(page)).some((e) => e.type === "transition-cancelled")).toBe(true);
    expect((await renderSnapshot(page)).director.activeId).toBe("diagnostic/geometry");
  });

  test("a failed destination keeps a safe state; context loss interrupts a running transition", async ({ page }) => {
    await fixtures(page, "failPrepare", "diagnostic/controlled");
    await motionNavigate(page, "transition-c");
    await expect.poll(async () => (await renderSnapshot(page)).director.status).toBe("failed");
    expect((await renderSnapshot(page)).director.transition).toBeNull();
    await motionNavigate(page, "transition-b");
    await waitScene(page, "diagnostic/replacement");
    // Lose the context at the exact moment the out phase is running (checked every animation frame).
    const armed = page.waitForFunction(
      () => {
        const snap = window.__ZERO_TO_RENDERING__.snapshot();
        if (snap.director.transition?.phase !== "out") return false;
        window.__ZERO_TO_RENDERING__.loseContext();
        return true;
      },
      null,
      { polling: "raf", timeout: 10_000 },
    );
    await motionNavigate(page, "transition-a");
    await armed;
    await expect.poll(async () => (await renderSnapshot(page)).director.status).toBe("suspended");
    expect((await renderSnapshot(page)).director.transition).toBeNull();
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitScene(page, "diagnostic/geometry"); // the latest request, after restoration
  });

  test("30 scene replacements with transitions keep one renderer and no leaked motion", async ({ page }) => {
    test.setTimeout(150_000);
    const before = await stats(page);
    const order = ["transition-b", "transition-c", "transition-a"];
    for (let i = 0; i < 30; i += 1) {
      await motionNavigate(page, order[i % 3]);
      await waitScene(page, { "transition-a": "diagnostic/geometry", "transition-b": "diagnostic/replacement", "transition-c": "diagnostic/controlled" }[order[i % 3]]);
    }
    await expect.poll(async () => (await renderSnapshot(page)).director.transition).toBeNull();
    const after = await stats(page);
    const snap = await renderSnapshot(page);
    expect(snap.identity).toMatchObject({ canvasId: 1, rendererId: 1, contextId: 1 });
    expect(snap.counters.rendererCreations).toBe(1);
    expect(after.activeTimelines).toBe(0);
    expect(after.liveTimelines).toBe(before.liveTimelines); // completed transition timelines are released
    expect(snap.ledger.live).toBe(4); // scene A: 2 owned + 2 shared, as in Phase 02.3
  });
});

test.describe("motion ownership", () => {
  test("hold preempts ambient; scroll is denied on the owned property only; a modal interrupts", async ({ page }) => {
    await gotoMotion(page, "ownership", { scene: "diagnostic/motion" });
    expect(await lab(page, "ownership", "startAmbient")).toBe(true);
    expect(await lab(page, "ownership", "owner")).toBe("lab:ownership");
    expect(await lab(page, "ownership", "ambientActive")).toBe(true);
    const control = page.locator(".hold-control");
    await control.focus();
    await page.keyboard.down("Space");
    await expect.poll(() => lab(page, "ownership", "owner")).toBe("lab:ownership-hold");
    expect(await lab(page, "ownership", "ambientKilled")).toBe(true);
    expect(await lab(page, "ownership", "requestScroll", "rotation")).toBe(false);
    expect(await lab(page, "ownership", "requestScroll", "position")).toBe(true);
    // unrelated DOM controls keep working while the hold owns the rotation
    await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "unified", exact: true }).focus();
    expect(await lab(page, "ownership", "holdState")).toMatch(/restoring|idle/); // focus left the control: interrupted
    await page.keyboard.up("Space");
    await expect.poll(() => lab(page, "ownership", "owner")).toBeNull();
    expect(await lab(page, "ownership", "startAmbient")).toBe(true);
  });

  test("scene disposal cancels scene-owned timelines; late callbacks cannot reach the new scene", async ({ page }) => {
    await gotoMotion(page, "ownership", { scene: "diagnostic/motion" });
    expect((await stats(page)).scopeOwners).toContain("scene:diagnostic/motion");
    expect((await stats(page)).activeTimelines).toBeGreaterThan(0); // scene ambient still running
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.request("diagnostic/geometry"));
    await waitScene(page, "diagnostic/geometry");
    await expect.poll(async () => (await stats(page)).scopeOwners).not.toContain("scene:diagnostic/motion");
    const frames = (await renderSnapshot(page)).counters.frames;
    await page.waitForTimeout(800);
    expect((await renderSnapshot(page)).counters.frames).toBe(frames); // nothing keeps rendering for the old scene
  });
});
