import { test, expect } from "./fixtures.js";

// Smoke tests for the retained Phase 02.0 baseline. They describe current behaviour only,
// not the future V3 experience. The network guard in fixtures.js applies to every test.

const isMobileViewport = (page) => page.viewportSize().width <= 640;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("homepage loads with the original logo and title", async ({ page }) => {
  await expect(page).toHaveTitle("Zero-To");
  await expect(page.getByRole("heading", { level: 1, name: "THIS IS OUR WORLD" })).toBeVisible();
  const logos = page.locator('img[src="/Zero-To-logoWhite.svg"]');
  await expect(logos).toHaveCount(2); // header wordmark and hero
  for (const logo of await logos.all()) {
    await expect.poll(() => logo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
});

test("renders every baseline section with its original heading", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main");
  await expect(page.getByRole("main")).toHaveAttribute("id", "main");
  for (const [id, heading] of [
    ["home", "THIS IS OUR WORLD"],
    ["work", "Latest Projects"],
    ["studio", "Discover The Journey Behind Our Brand"],
    ["services", "Our Services"],
    ["contact", "Contact Form"],
  ]) {
    await expect(page.locator(`section#${id}`)).toHaveCount(1);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeAttached();
  }
  await expect(page.getByRole("heading", { name: "Our Customers Are Our Partners" })).toBeAttached();
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("lists the four campaigns and loads their images when scrolled into view", async ({ page }) => {
  const cases = page.locator("#work article");
  await expect(cases).toHaveCount(4);
  await expect(cases.getByRole("heading", { level: 3 })).toHaveText([
    "IDEA ESTATE",
    "Aghnam Aldera",
    "efreshha w farfeshha",
    "monstel",
  ]);
  const images = page.locator("#work img");
  // Lazy: no image source is assigned while the section is more than 300 px below the viewport
  // (IntersectionObserver rootMargin). On short layouts the section starts inside that margin.
  const startsFar = await page.locator("#work").evaluate((el) => el.getBoundingClientRect().top > window.innerHeight + 300);
  if (startsFar) await expect(images.first()).not.toHaveAttribute("src", /.+/);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute("src", /\/assets\/[a-z]+-[\w-]+\.webp$/);
    await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(image).toHaveAttribute("alt", /campaign artwork$/);
  }
});

test("shows the six original services and opens a disclosure", async ({ page }) => {
  const summaries = page.locator("#services summary");
  await expect(summaries).toHaveText(["Web Development", "Branding", "Social Media", "Creative", "Media", "Marketing"]);
  const first = page.locator("#services details").first();
  await expect(first).not.toHaveAttribute("open", "");
  await summaries.first().click();
  await expect(first).toHaveAttribute("open", "");
  await expect(first.getByText("We develop high-quality, responsive websites")).toBeVisible();
});

test("navigation anchors move to their sections", async ({ page }) => {
  const targets = [["Latest Projects", "work"], ["About Us", "studio"], ["Services", "services"]];
  for (const [label, id] of targets) {
    if (isMobileViewport(page)) await page.getByRole("button", { name: /Menu/ }).click();
    await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect.poll(() => page.locator(`#${id}`).evaluate((el) => Math.abs(el.getBoundingClientRect().top) < window.innerHeight)).toBe(true);
  }
  await page.getByRole("link", { name: /^Contact/ }).first().click();
  await expect(page).toHaveURL(/#contact$/);
});

test("mobile menu opens, closes on Escape and returns focus", async ({ page }) => {
  test.skip(!isMobileViewport(page), "The menu toggle exists only at mobile widths.");
  const toggle = page.locator("button.menu-toggle"); // label switches between "Menu" and "Close"
  const nav = page.locator("#site-nav");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link", { name: "Philosophy" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();
  // Outside pointer press also closes it.
  await toggle.click();
  await page.locator("#contact").click({ position: { x: 5, y: 5 } });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("showreel opens on demand and unmounts the video when closed", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "Showreel" });
  await expect(page.locator("video")).toHaveCount(0);
  await page.getByRole("button", { name: "Play showreel" }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("video")).toHaveAttribute("src", "/home_video.mp4");
  await dialog.getByRole("button", { name: "Close showreel" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("video")).toHaveCount(0);
});

test("contact form renders the existing fields", async ({ page }) => {
  const form = page.locator("#contact form");
  await expect(form.getByLabel("Name")).toHaveAttribute("required", "");
  await expect(form.getByLabel("Email")).toHaveAttribute("type", "email");
  await expect(form.getByLabel(/Phone Number/)).not.toHaveAttribute("required", "");
  await expect(form.getByLabel("Your Message")).toHaveAttribute("required", "");
  await expect(form.getByRole("button", { name: /Send message/ })).toBeEnabled();
  // The empty status line is display:none on small screens, so query it by attribute.
  await expect(form.locator('[role="status"]')).toBeAttached();
});

test("Pricing is absent from the page and the build", async ({ page, request }) => {
  await expect(page.getByText(/pricing/i)).toHaveCount(0);
  await expect(page.locator("#pricing")).toHaveCount(0);
  for (const path of ["/MoonPricing.png", "/marsPricing.png", "/jubiterpricing.png", "/PricingbackG.jpg"]) {
    const response = await request.get(path);
    // vite preview falls back to index.html for unknown paths; the image itself must be gone.
    expect(response.headers()["content-type"] ?? "").not.toMatch(/^image\//);
  }
});

test("no horizontal overflow at the tested viewport", async ({ page }) => {
  for (const id of ["home", "work", "studio", "services", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow near #${id}`).toBeLessThanOrEqual(0);
  }
});

test.describe("reduced motion", () => {
  test("sticky campaign stacking is disabled when reduced motion is requested", async ({ page }) => {
    test.skip(isMobileViewport(page), "Sticky stacking only applies at ≥840 px wide and ≥680 px high.");
    const position = () => page.locator("#work article").first().evaluate((el) => getComputedStyle(el).position);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await position()).toBe("sticky");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await position()).toBe("static");
  });
});
