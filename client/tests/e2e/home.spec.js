import { test, expect } from "./fixtures.js";
import { isMobileViewport, horizontalOverflow, PROJECTS } from "./helpers.js";

// Preserved functionality on the homepage (behaviour carried from the Phase 02.0/02.1 baseline
// into the Phase 02.2 shell). The network guard in fixtures.js applies to every test.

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

test("renders the homepage sections in their original order with original headings", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main");
  await expect(page.getByRole("main")).toHaveAttribute("id", "main");
  const ids = await page.locator("main > section[id]").evaluateAll((els) => els.map((el) => el.id));
  expect(ids).toEqual(["home", "work", "about", "services", "contact"]);
  for (const [id, heading] of [
    ["home", "THIS IS OUR WORLD"],
    ["work", "Latest Projects"],
    ["about", "Discover The Journey Behind Our Brand"],
    ["services", "Our Services"],
    ["contact", "Contact Form"],
  ]) {
    await expect(page.locator(`section#${id}`).getByRole("heading", { name: heading, exact: true })).toBeAttached();
  }
  // Philosophy is reached through About.
  await expect(page.locator("#about #philosophy").getByRole("heading", { name: "Our Customers Are Our Partners" })).toBeAttached();
  await expect(page.getByText(/Our clients are our partners/i)).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("lists the four campaigns, loads their images on approach and links each to its project", async ({ page }) => {
  const cases = page.locator("#work article");
  await expect(cases).toHaveCount(4);
  await expect(cases.getByRole("heading", { level: 3 })).toHaveText(PROJECTS.map((p) => p.name));
  const images = page.locator("#work img");
  // Lazy: no image source is assigned while the section is more than 300 px below the viewport.
  const startsFar = await page.locator("#work").evaluate((el) => el.getBoundingClientRect().top > window.innerHeight + 300);
  if (startsFar) await expect(images.first()).not.toHaveAttribute("src", /.+/);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute("src", /\/assets\/[a-z]+-[\w-]+\.webp$/);
    await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(image).toHaveAttribute("alt", /campaign artwork$/);
  }
  for (const [index, project] of PROJECTS.entries()) {
    await expect(cases.nth(index).getByRole("link", { name: `View project: ${project.name}` })).toHaveAttribute("href", `/work/${project.slug}`);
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
  await page.keyboard.press("Enter"); // the focused summary toggles with the keyboard too
  await expect(first).not.toHaveAttribute("open", "");
});

test("showreel opens on demand and unmounts the video when closed", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "Showreel" });
  await expect(page.locator("video")).toHaveCount(0); // no video at initial load
  const opener = page.getByRole("button", { name: "Play showreel" });
  await opener.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("video")).toHaveAttribute("src", "/home_video.mp4");
  await dialog.getByRole("button", { name: "Close showreel" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("video")).toHaveCount(0);
  await expect(opener).toBeFocused();
  // Escape closes it as well.
  await opener.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("video")).toHaveCount(0);
});

test("contact form renders the existing fields only", async ({ page }) => {
  const form = page.locator("#contact form");
  await expect(form.getByLabel("Name")).toHaveAttribute("required", "");
  await expect(form.getByLabel("Email")).toHaveAttribute("type", "email");
  await expect(form.getByLabel(/Phone Number/)).not.toHaveAttribute("required", "");
  await expect(form.getByLabel("Your Message")).toHaveAttribute("required", "");
  await expect(form.getByRole("button", { name: /Send message/ })).toBeEnabled();
  await expect(form.locator('[role="status"]')).toBeAttached(); // empty status is display:none
  // Service selection and budget belong to Phase 09.
  await expect(form.locator("input, textarea, select")).toHaveCount(4);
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
  for (const id of ["home", "work", "about", "services", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    expect(await horizontalOverflow(page), `overflow near #${id}`).toBeLessThanOrEqual(0);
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

  test("motion duration tokens collapse when reduced motion is requested", async ({ page }) => {
    // The production build minifies the value (240ms → .24s), so compare milliseconds.
    const duration = () => page.evaluate(() => {
      const value = getComputedStyle(document.documentElement).getPropertyValue("--duration-base").trim();
      return value.endsWith("ms") ? parseFloat(value) : parseFloat(value) * 1000;
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await duration()).toBe(240);
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await duration()).toBeLessThanOrEqual(0.01);
  });
});
