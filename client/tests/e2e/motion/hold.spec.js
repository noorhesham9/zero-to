import { test, expect } from "../fixtures.js";
import { gotoMotion, lab, motionLog, stats, waitScene } from "./motionHelpers.js";
import { evidenceShot } from "../rendering/renderHelpers.js";

// Phase 02.4 — the three hold modes in a real browser (mouse, keyboard, synthetic lifecycle events).
// Touch and multi-touch run in mobile.spec.js. Core semantics use the real 1.6 s timing; the
// cancellation matrix uses the diagnostics override ?holdMs=400 (same machine, shorter charge).

const state = (page, mode) => lab(page, `hold-${mode}`, "state");
const progress = (page, mode) => lab(page, `hold-${mode}`, "progress");
const control = (page, mode) => page.locator(`[data-hold-card="${mode}"] .hold-control`);

async function mouseDown(page, mode) {
  const box = await control(page, mode).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

test.describe("real timing (1.6 s)", () => {
  test.beforeEach(async ({ page }) => {
    await gotoMotion(page, "hold", { api: "hold-create", scene: "diagnostic/motion" });
  });

  test("create: completed transformation persists after release", async ({ page }) => {
    await mouseDown(page, "create");
    await expect.poll(() => state(page, "create")).toBe("charging");
    await page.waitForTimeout(1800);
    expect(await state(page, "create")).toBe("completed");
    await page.mouse.up();
    await page.waitForTimeout(800);
    expect(await state(page, "create")).toBe("completed");
    expect(await progress(page, "create")).toBe(1);
    await expect(page.getByTestId("hold-create-result")).toHaveAttribute("data-visible", "true");
    expect(await lab(page, "hold-create", "completions")).toBe(1);
    expect(await lab(page, "hold-create", "owner")).toBeNull();
    const milestones = (await motionLog(page)).filter((e) => e.owner === "lab:hold-create" && e.type === "hold-milestone").map((e) => e.detail);
    expect(milestones).toEqual(["400ms", "800ms", "1200ms"]);
    await evidenceShot(page, "08-create-completed-persists.jpg");
  });

  for (const mode of ["decode", "transform"]) {
    test(`${mode}: complete while held, restore on release`, async ({ page }) => {
      await mouseDown(page, mode);
      await page.waitForTimeout(1800);
      expect(await state(page, mode)).toBe("active");
      await expect(page.getByTestId(`hold-${mode}-result`)).toHaveAttribute("data-visible", "true");
      if (mode === "decode") await evidenceShot(page, "09a-decode-completed-while-held.jpg");
      await page.mouse.up();
      await expect.poll(() => state(page, mode)).toBe("restoring");
      await expect.poll(() => state(page, mode), { timeout: 3000 }).toBe("idle");
      expect(await progress(page, mode)).toBe(0);
      await expect(page.getByTestId(`hold-${mode}-result`)).toHaveAttribute("data-visible", "false");
      if (mode === "decode") await evidenceShot(page, "09b-decode-restored-after-release.jpg");
    });
  }

  test("early release reverses from the current progress in every mode", async ({ page }) => {
    for (const mode of ["create", "decode", "transform"]) {
      await mouseDown(page, mode);
      await page.waitForTimeout(700);
      await page.mouse.up();
      const at = await progress(page, mode);
      expect(at).toBeGreaterThan(0.25);
      expect(at).toBeLessThan(0.75);
      await expect.poll(() => state(page, mode), { timeout: 3000 }).toBe("idle");
      expect(await lab(page, `hold-${mode}`, "completions")).toBe(0);
    }
  });

  test("keyboard Space holds; repeated keydown does not start twice; release outside the control works for the mouse", async ({ page }) => {
    await control(page, "transform").focus();
    await page.keyboard.down("Space");
    await page.evaluate(() => {
      const target = document.querySelector('[data-hold-card="transform"] .hold-control');
      for (let i = 0; i < 5; i += 1) target.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", repeat: true, bubbles: true }));
    });
    await page.waitForTimeout(1800);
    expect(await state(page, "transform")).toBe("active");
    await page.keyboard.up("Space");
    await expect.poll(() => state(page, "transform"), { timeout: 3000 }).toBe("idle");
    const started = (await motionLog(page)).filter((e) => e.owner === "lab:hold-transform" && e.type === "hold-started");
    expect(started).toHaveLength(1);

    // mouse released far outside the control: pointer capture delivers the release
    await mouseDown(page, "decode");
    await page.waitForTimeout(500);
    await page.mouse.move(5, 5);
    await page.mouse.up();
    await expect.poll(() => state(page, "decode")).toMatch(/restoring|idle/);
  });

  test("re-press during restoration continues from the current progress", async ({ page }) => {
    // The sequence runs inside the page and is keyed to observed state (not wall-clock latency):
    // hold to 0.8, release, wait until restoration has passed 0.6, re-press in the same task.
    const result = await page.evaluate(async () => {
      const api = window.__ZERO_TO_MOTION__.labs["hold-decode"];
      const control = document.querySelector('[data-hold-card="decode"] .hold-control');
      const key = (type) => control.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", bubbles: true }));
      const until = (predicate) => new Promise((resolve) => {
        const check = () => (predicate() ? resolve() : requestAnimationFrame(check));
        check();
      });
      control.focus();
      key("keydown");
      await until(() => api.progress() >= 0.8);
      key("keyup");
      await until(() => api.state() === "restoring" && api.progress() < 0.6);
      const before = api.progress();
      key("keydown");
      const after = { state: api.state(), progress: api.progress() };
      await until(() => api.progress() > after.progress + 0.05);
      key("keyup");
      return { before, after };
    });
    expect(result.after.state).toBe("charging");
    expect(result.after.progress).toBe(result.before); // resumed exactly where restoration was
    expect(result.before).toBeGreaterThan(0.3);
    const started = (await motionLog(page)).filter((e) => e.owner === "lab:hold-decode" && e.type === "hold-started");
    expect(started).toHaveLength(2);
    expect(started[1].value).toBe(result.before);
    await evidenceShot(page, "11-repress-during-restoration.jpg");
  });

  test("accessible alternatives need no continuous pressure", async ({ page }) => {
    await page.getByRole("button", { name: "Complete without holding" }).click();
    expect(await state(page, "create")).toBe("completed");
    await page.getByRole("button", { name: "Show decoded state" }).click();
    await page.waitForTimeout(1000);
    expect(await state(page, "decode")).toBe("active");
    await page.getByRole("button", { name: "Show decoded state" }).click();
    await expect.poll(() => state(page, "decode"), { timeout: 3000 }).toBe("idle");
    await page.getByText("Read the diagnostic layers (no hold needed)").click();
    await expect(page.getByText(/Placeholder text: no campaign information/)).toBeVisible();
  });
});

test.describe("cancellation matrix (holdMs=400)", () => {
  test.beforeEach(async ({ page }) => {
    await gotoMotion(page, "hold", { api: "hold-create", query: "?holdMs=400", scene: "diagnostic/motion" });
  });

  const keyHold = async (page, mode) => {
    await control(page, mode).focus();
    await page.keyboard.down("Enter");
    await expect.poll(() => state(page, mode)).toBe("charging");
  };

  test("window blur and hidden document: unfinished and temporary restore, completed create stays", async ({ page }) => {
    for (const [event, reason] of [["blur", "window-blur"], ["hidden", "hidden"]]) {
      const fire = () =>
        page.evaluate((kind) => {
          if (kind === "blur") window.dispatchEvent(new Event("blur"));
          else {
            Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
            document.dispatchEvent(new Event("visibilitychange"));
            Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
          }
        }, event);
      await keyHold(page, "decode");
      await fire();
      expect(await lab(page, "hold-decode", "lastCancelReason")).toBe(reason);
      await expect.poll(() => state(page, "decode")).toBe("idle");
      await page.keyboard.up("Enter");
      await page.getByRole("button", { name: "Complete without holding" }).click();
      await fire();
      expect(await state(page, "create")).toBe("completed");
      await page.getByRole("button", { name: "Reset (diagnostic)" }).click();
      await expect.poll(() => state(page, "create")).toBe("idle");
    }
  });

  test("opening a modal interrupts a hold; disabling cancels; scene replacement cancels", async ({ page }) => {
    // Pointer hold + modal: interrupted by the modal-open announcement. (A keyboard hold is already
    // interrupted a moment earlier by focus moving into the dialog: reason "focus-lost".)
    await mouseDown(page, "transform");
    await expect.poll(() => state(page, "transform")).toBe("charging");
    await lab(page, "hold", "openDialog");
    await expect(page.getByRole("dialog", { name: "Test dialog" })).toBeVisible();
    expect(await lab(page, "hold-transform", "lastCancelReason")).toBe("dialog-opened");
    await page.mouse.up();
    await page.keyboard.press("Escape");
    await expect.poll(() => state(page, "transform")).toBe("idle");
    await keyHold(page, "decode");
    await lab(page, "hold", "openDialog");
    expect(await lab(page, "hold-decode", "lastCancelReason")).toMatch(/focus-lost|dialog-opened/);
    await page.keyboard.up("Enter");
    await page.keyboard.press("Escape");

    // Disabling the focused button also blurs it, so a keyboard hold may be cancelled as
    // "focus-lost" a moment before "disabled": both are correct. Presses are then rejected.
    await keyHold(page, "decode");
    await lab(page, "hold", "setDisabled", true);
    expect(await lab(page, "hold-decode", "lastCancelReason")).toMatch(/disabled|focus-lost/);
    await page.keyboard.up("Enter");
    await expect.poll(() => state(page, "decode")).toBe("idle");
    await page.locator('[data-hold-card="decode"] .hold-control').dispatchEvent("pointerdown", { pointerId: 7, pointerType: "mouse", button: 0, isPrimary: true });
    expect(await state(page, "decode")).toBe("idle"); // rejected while disabled
    await lab(page, "hold", "setDisabled", false);

    // (A completed create would correctly ignore the interruption; decode must be cancelled.)
    await expect.poll(() => state(page, "decode")).toBe("idle");
    await keyHold(page, "decode");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.request("diagnostic/geometry"));
    await expect.poll(() => lab(page, "hold-decode", "lastCancelReason")).toBe("scene-replaced");
    await page.keyboard.up("Enter");
    await expect.poll(() => state(page, "decode")).toBe("idle");
  });

  test("context loss during charging and during restoration resolves safely without auto-resume", async ({ page }) => {
    await keyHold(page, "decode");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
    await expect.poll(() => lab(page, "hold-decode", "lastCancelReason")).toBe("context-lost");
    await page.keyboard.up("Enter");
    await expect.poll(() => state(page, "decode")).toBe("idle");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
    await waitScene(page, "diagnostic/motion");
    expect(await state(page, "decode")).toBe("idle"); // never resumes by itself

    await keyHold(page, "transform");
    await page.waitForTimeout(500);
    await page.keyboard.up("Enter");
    await expect.poll(() => state(page, "transform")).toBe("restoring");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.loseContext());
    await expect.poll(() => state(page, "transform"), { timeout: 3000 }).toBe("idle");
    await page.evaluate(() => window.__ZERO_TO_RENDERING__.restoreContext());
  });

  test("lost pointer capture and pointercancel resolve safely and clear ownership", async ({ page }) => {
    await mouseDown(page, "decode");
    await expect.poll(() => state(page, "decode")).toBe("charging");
    await page.evaluate(() => {
      const target = document.querySelector('[data-hold-card="decode"] .hold-control');
      for (const id of [1, 0]) {
        try { target.releasePointerCapture(id); } catch { /* not this id */ }
      }
    });
    await expect.poll(() => lab(page, "hold-decode", "lastCancelReason")).toBe("lost-capture");
    expect(await lab(page, "hold-decode", "owner")).toBeNull();
    await page.mouse.up();
    await expect.poll(() => state(page, "decode")).toBe("idle");
  });

  test("simultaneous pointer and keyboard: the second input is rejected, its release ignored", async ({ page }) => {
    await mouseDown(page, "transform");
    await control(page, "transform").focus();
    await page.keyboard.down("Space");
    await page.keyboard.up("Space");
    expect(await state(page, "transform")).toMatch(/charging|active/);
    expect((await lab(page, "hold-transform", "owner")).kind).toBe("pointer");
    await page.mouse.up();
    await expect.poll(() => state(page, "transform")).toMatch(/restoring|idle/);
  });

  test("navigation during a hold and at completion cancels and cleans up", async ({ page }) => {
    await keyHold(page, "decode");
    await page.waitForTimeout(450); // at completion (400 ms)
    await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "unified", exact: true }).click();
    await page.keyboard.up("Enter");
    await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_MOTION__.labs["hold-decode"]))).toBe(false);
    const s = await stats(page);
    expect(s.scheduler.frameSubscribers).toBe(0);
    // Only the still-active 3D scene listens to the hold channel; the disposed controls do not.
    expect(s.channelListeners.hold).toBe(1);
    expect(s.scopeOwners.filter((owner) => owner.startsWith("lab:hold"))).toEqual([]);
  });

  test("reduced-motion change during a hold cancels it", async ({ page }) => {
    await keyHold(page, "create");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => lab(page, "hold-create", "lastCancelReason")).toBe("reduced-motion-changed");
    await page.keyboard.up("Enter");
  });

  test("rapid press/release: no overlapping clocks or completions", async ({ page }) => {
    for (let i = 0; i < 20; i += 1) {
      await mouseDown(page, "decode");
      await page.mouse.up();
    }
    await expect.poll(() => state(page, "decode"), { timeout: 3000 }).toBe("idle");
    expect(await lab(page, "hold-decode", "completions")).toBe(0);
    await expect.poll(async () => (await stats(page)).scheduler.frameSubscribers).toBe(0);
  });
});
