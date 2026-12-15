import { test, expect } from "../fixtures.js";
import { gotoMotion, holdToFull, lab, stats, waitScene } from "./motionHelpers.js";

// Phase 02.4 — React StrictMode (development server): double effect runs must not create duplicate
// hold machines, scopes, ScrollTriggers, ticker listeners or completions.

test.setTimeout(90_000);

test("hold, scroll and composition labs survive StrictMode double effects without duplicates", async ({ page }) => {
  await gotoMotion(page, "hold", { api: "hold-create", query: "?holdMs=400" });
  await waitScene(page, "diagnostic/motion", 60_000); // the dev server compiles the renderer on first use
  const control = page.locator('[data-hold-card="create"] .hold-control');
  await control.focus();
  await page.keyboard.down("Enter");
  await holdToFull(page, "create");
  await page.keyboard.up("Enter");
  expect(await lab(page, "hold-create", "state")).toBe("completed");
  expect(await lab(page, "hold-create", "completions")).toBe(1);
  expect(await lab(page, "hold-create", "progressListeners")).toBeLessThanOrEqual(3);
  const holdScopes = (await stats(page)).scopeOwners.filter((o) => o.startsWith("lab:"));
  expect(holdScopes).toEqual([]);

  await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "scroll", exact: true }).click();
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_MOTION__.labs.scroll))).toBe(true);
  await expect.poll(async () => (await stats(page)).scrollTriggers).toBe(1);
  expect((await stats(page)).pinSpacers).toBe(1);
  expect((await stats(page)).scopeOwners.filter((o) => o === "lab:scroll")).toHaveLength(1);
  await page.getByRole("navigation", { name: "Motion labs" }).getByRole("link", { name: "composition", exact: true }).click();
  await expect.poll(() => page.evaluate(() => Boolean(window.__ZERO_TO_MOTION__.labs.composition))).toBe(true);
  await expect.poll(async () => (await stats(page)).scrollTriggers).toBe(0);
  await waitScene(page, "diagnostic/composition", 60_000);
  expect(await page.locator("#scene-host .hc-back").count()).toBe(1);
  expect((await stats(page)).scopeOwners.filter((o) => o === "lab:composition")).toHaveLength(1);
});
