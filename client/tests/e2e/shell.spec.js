import { test, expect } from "./fixtures.js";
import { isMobileViewport, horizontalOverflow, openNavigationItem } from "./helpers.js";

// Persistent shell, layer contract, accessibility foundation and responsive layout (Phase 02.2).

test("the shell persists across route changes (header node is not remounted)", async ({ page }) => {
  await page.goto("/");
  await page.locator("header.site-header").evaluate((el) => { el.dataset.persistMarker = "kept"; });
  await openNavigationItem(page, "WORK");
  await expect(page).toHaveURL("/work");
  await page.getByRole("link", { name: /monstel/ }).first().click();
  await expect(page).toHaveURL("/work/monstel");
  await expect(page.locator("header.site-header")).toHaveAttribute("data-persist-marker", "kept");
  await expect(page.locator("#scene-host")).toHaveCount(1);
});

test("one main landmark, one level-1 heading and a working skip link on every route", async ({ page }) => {
  for (const path of ["/", "/work", "/work/royal-tower", "/missing"]) {
    await page.goto(path);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
  }
  await page.goto("/work");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("the scene host is empty, behind content and never intercepts input; no canvas or WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    window.__webglContexts = 0;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (/webgl|experimental-webgl/.test(String(type))) window.__webglContexts += 1;
      return original.call(this, type, ...rest);
    };
  });
  for (const path of ["/", "/work", "/work/monstel"]) {
    await page.goto(path);
    const host = page.locator("#scene-host");
    await expect(host).toHaveAttribute("aria-hidden", "true");
    expect(await host.evaluate((el) => el.childElementCount)).toBe(0);
    const style = await host.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { pointerEvents: cs.pointerEvents, position: cs.position, z: Number(cs.zIndex) };
    });
    expect(style).toMatchObject({ pointerEvents: "none", position: "fixed" });
    const mainZ = await page.locator("main").evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
    expect(style.z).toBeLessThan(mainZ + 1);
    // The element at the centre of the viewport is page content, not the scene host.
    const hit = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("#scene-host"));
    expect(hit).toBeNull();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(await page.evaluate(() => window.__webglContexts)).toBe(0);
  }
});

test("desktop navigation marks the current route", async ({ page }) => {
  test.skip(isMobileViewport(page), "Inline navigation is shown only at ≥768 px.");
  await page.goto("/work/aghnam-aldera");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link", { name: "WORK", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "HOME", exact: true })).not.toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
});

test.describe("mobile menu", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!isMobileViewport(page), "The menu button is shown only below 768 px.");
    await page.goto("/");
  });

  test("opens as a modal dialog, traps the page and returns focus on Escape", async ({ page }) => {
    const toggle = page.getByRole("button", { name: "Menu", exact: true });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await expect(dialog).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(dialog.getByRole("button", { name: "Close menu" })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    // Background content is inert while the modal is open.
    expect(await page.evaluate(() => document.querySelector("dialog#site-menu").matches(":modal"))).toBe(true);
    // A click on page content behind the modal does not reach it.
    const behind = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 20)?.closest("dialog#site-menu"));
    expect(behind).not.toBeNull();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("lists the five approved items and closes on navigation", async ({ page }) => {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    const nav = dialog.getByRole("navigation", { name: "Main navigation" });
    await expect(nav.getByRole("link")).toHaveText(["HOME", "WORK", "SERVICES", "ABOUT", "CONTACT"]);
    await nav.getByRole("link", { name: "WORK", exact: true }).click();
    await expect(page).toHaveURL("/work");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Work");
  });

  test("the close button closes the menu", async ({ page }) => {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(page.getByRole("dialog", { name: "Site menu" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
  });
});

test("keyboard focus is visible on interactive elements", async ({ page }) => {
  await page.goto("/work");
  await page.keyboard.press("Tab"); // skip link
  await page.keyboard.press("Tab"); // logo
  const outline = await page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement);
    return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
});

test.describe("responsive layout without horizontal overflow", () => {
  test.skip(({ isMobile }) => isMobile, "Viewport sweep runs once, in the desktop project.");
  const sizes = [[320, 640], [375, 812], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [844, 390], [667, 375]];
  for (const [width, height] of sizes) {
    test(`${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const path of ["/", "/work", "/work/efreshha-w-farfeshha", "/missing"]) {
        await page.goto(path);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        expect(await horizontalOverflow(page), `${path} at ${width}×${height}`).toBeLessThanOrEqual(0);
        const menuVisible = await page.getByRole("button", { name: "Menu", exact: true }).isVisible();
        expect(menuVisible, "menu button visibility").toBe(width < 768);
      }
    });
  }
});

test("initial load without WebGL 2 requests only the entry and entrance shell, no video and no full-size artwork", async ({ page }) => {
  const requests = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const chunks = (extension) => requests.filter((path) => path.endsWith(extension)).map((path) => path.split("/").pop().split("-")[0]).sort();
  expect(chunks(".js")).toEqual(["Entrance", "index", "renderDiagnostics"]);
  expect(chunks(".css")).toEqual(["Entrance", "index"]);
  expect(requests.filter((path) => /\.(mp4|webm)$/.test(path))).toEqual([]);
  expect(requests.filter((path) => /^\/project\d\w*\.jpeg$/.test(path))).toEqual([]);
});

test("footer keeps the verified social links, opening in a new tab", async ({ page }) => {
  await page.goto("/work");
  const social = page.getByRole("contentinfo").getByRole("navigation", { name: "Social profiles" });
  await expect(social.getByRole("link", { name: /Facebook/ })).toHaveAttribute("href", "https://web.facebook.com/ZER0.T0");
  await expect(social.getByRole("link", { name: /Instagram/ })).toHaveAttribute("href", "https://www.instagram.com/zeroto.marketing.agency");
  for (const link of await social.getByRole("link").all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener|noreferrer/); // noreferrer implies noopener (HTML spec)
    await expect(link).toContainText("(opens in a new tab)");
  }
  await expect(page.getByRole("link", { name: /Back to top/ })).toHaveAttribute("href", "#main");
});

test("doubling the root text size keeps every route readable without horizontal overflow", async ({ page, isMobile }) => {
  test.skip(isMobile, "Runs once, in the desktop project, at five viewport sizes.");
  for (const [width, height] of [[320, 800], [360, 800], [390, 844], [768, 1024], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    for (const path of ["/", "/work", "/work/monstel", "/missing"]) {
      await page.goto(path);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      expect(await horizontalOverflow(page), `${path} at ${width}px with 200% text`).toBeLessThanOrEqual(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  }
});
