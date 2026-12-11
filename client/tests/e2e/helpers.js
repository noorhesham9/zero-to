import { expect } from "./fixtures.js";

// Shared helpers for the browser tests (Phase 02.2).

export const MOBILE_MAX = 767; // the header switches to the menu button below 768 px
export const isMobileViewport = (page) => page.viewportSize().width <= MOBILE_MAX;

/** Activate a primary navigation item the way a visitor would at the current viewport. */
export async function openNavigationItem(page, label) {
  if (isMobileViewport(page)) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Site menu" })).toBeVisible();
  }
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: label, exact: true }).click();
}

/** Horizontal overflow of the document in CSS pixels (0 when none). */
export const horizontalOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

export const PROJECTS = [
  { slug: "royal-tower", name: "IDEA ESTATE" },
  { slug: "aghnam-aldera", name: "Aghnam Aldera" },
  { slug: "efreshha-w-farfeshha", name: "efreshha w farfeshha" },
  { slug: "monstel", name: "monstel" },
];
