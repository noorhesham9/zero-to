import { test, expect } from "./fixtures.js";
import { openNavigationItem, PROJECTS } from "./helpers.js";

// Routing and navigation (Phase 02.2): deep links, reload, history, return links, cross-route
// section links, unknown routes and slugs, titles, artwork and scroll restoration.
// vite preview serves index.html for unknown paths, like the SPA rewrite a host must provide.

const announcer = (page) => page.getByTestId("route-announcer");

test("every public route deep-links with its own title and heading", async ({ page }) => {
  const routes = [
    ["/", "Zero-To", "THIS IS OUR WORLD"],
    ["/work", "Work — Zero-To", "Work"],
    ...PROJECTS.map((p) => [`/work/${p.slug}`, `${p.name} — Work — Zero-To`, p.name]),
  ];
  for (const [path, title, heading] of routes) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
  }
});

test("the work archive lists every project with thumbnail, description and link", async ({ page }) => {
  await page.goto("/work");
  const items = page.locator(".archive-item");
  await expect(items).toHaveCount(4);
  for (const [index, project] of PROJECTS.entries()) {
    const item = items.nth(index);
    await expect(item.getByRole("heading", { level: 2 })).toHaveText(project.name);
    await expect(item.getByRole("link")).toHaveAttribute("href", `/work/${project.slug}`);
    const image = item.locator("img");
    await expect(image).toHaveAttribute("alt", /campaign artwork$/);
    await expect(image).toHaveAttribute("src", /\/assets\/[a-z]+-[\w-]+\.webp$/); // thumbnails only
    await expect(item.locator("p")).not.toBeEmpty();
  }
  await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
});

test("project pages show retained content, artwork, a return link and the next project", async ({ page }) => {
  for (const [index, project] of PROJECTS.entries()) {
    await page.goto(`/work/${project.slug}`);
    const art = page.locator(".project-art img");
    await expect(art).toHaveAttribute("alt", /campaign artwork$/);
    await expect.poll(() => art.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(art).toHaveAttribute("srcset", /\.webp 760w, \/project\d\w*\.jpeg \d+w$/);
    await expect(page.locator(".project-description")).not.toBeEmpty();
    await expect(page.getByRole("link", { name: "Back to work" })).toHaveAttribute("href", "/work");
    const next = PROJECTS[(index + 1) % PROJECTS.length];
    await expect(page.getByRole("link", { name: `Next project: ${next.name}` })).toHaveAttribute("href", `/work/${next.slug}`);
    await expect(page.getByText(/hold to decode/i)).toHaveCount(0);
  }
  await page.goto("/work/royal-tower");
  await expect(page.locator(".project-facts")).toContainText("Royal Tower");
});

test("unknown paths and slugs render the not-found page without redirecting", async ({ page }) => {
  for (const path of ["/does-not-exist", "/work/unknown-project", "/pricing", "/__design-system"]) {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await expect(page).toHaveTitle("Page not found — Zero-To");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    await expect(page.getByRole("link", { name: "Go to the homepage" })).toHaveAttribute("href", "/");
    await expect(page.getByRole("link", { name: "See the work" })).toHaveAttribute("href", "/work");
  }
});

test("client-side navigation, back and forward, and reload", async ({ page }) => {
  await page.goto("/");
  await openNavigationItem(page, "WORK");
  await expect(page).toHaveURL("/work");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Work");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(announcer(page)).toHaveText("Work — Zero-To");

  await page.getByRole("link", { name: /Aghnam Aldera/ }).first().click();
  await expect(page).toHaveURL("/work/aghnam-aldera");
  await expect(page).toHaveTitle("Aghnam Aldera — Work — Zero-To");
  await expect(announcer(page)).toHaveText("Aghnam Aldera — Work — Zero-To");

  await page.getByRole("link", { name: "Next project: efreshha w farfeshha" }).click();
  await expect(page).toHaveURL("/work/efreshha-w-farfeshha");

  await page.goBack();
  await expect(page).toHaveURL("/work/aghnam-aldera");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aghnam Aldera");
  await page.goBack();
  await expect(page).toHaveURL("/work");
  await page.goForward();
  await expect(page).toHaveURL("/work/aghnam-aldera");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aghnam Aldera");
  await page.getByRole("link", { name: "Back to work" }).click();
  await expect(page).toHaveURL("/work");
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL("/");
  await expect(page).toHaveTitle("Zero-To");
});

test("cross-route section links reach the homepage section and move focus there", async ({ page }) => {
  for (const [label, id] of [["SERVICES", "services"], ["ABOUT", "about"], ["CONTACT", "contact"]]) {
    await page.goto("/work");
    await openNavigationItem(page, label);
    await expect(page).toHaveURL(`/#${id}`);
    const section = page.locator(`#${id}`);
    await expect.poll(() => section.evaluate((el) => Math.abs(el.getBoundingClientRect().top) < window.innerHeight / 2)).toBe(true);
    await expect(section).toBeFocused();
  }
  // Same-page section link.
  await page.goto("/");
  await openNavigationItem(page, "SERVICES");
  await expect(page).toHaveURL("/#services");
  await expect(page.locator("#services")).toBeFocused();
});

test("hash deep links scroll to their section on first load", async ({ page }) => {
  for (const id of ["work", "about", "philosophy", "services", "contact"]) {
    await page.goto(`/#${id}`);
    await expect.poll(() => page.locator(`#${id}`).evaluate((el) => Math.abs(el.getBoundingClientRect().top) < window.innerHeight / 2)).toBe(true);
  }
});

test("scroll position of the work archive is restored after visiting a project", async ({ page }) => {
  await page.goto("/work");
  const last = page.locator(".archive-item").last();
  await last.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 40));
  const before = await page.evaluate(() => Math.round(window.scrollY));
  expect(before).toBeGreaterThan(0);
  await last.getByRole("link").click();
  await expect(page).toHaveURL("/work/monstel");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0); // new page starts at the top
  await page.goBack();
  await expect(page).toHaveURL("/work");
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(before);
});

test("the design-system specimen is not part of the production build", async ({ page }) => {
  await page.goto("/__design-system");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await expect(page.getByText("Design system specimen")).toHaveCount(0);
});
