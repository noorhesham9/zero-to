import { test, expect } from "../fixtures.js";
import { SCENES, evidenceShot, gotoLab, hue, labNavigate, samplePixel, screenPixel, waitForActive } from "./renderHelpers.js";

// Phase 02.3 — DOM and canvas layer integration with an actual rendered scene (diagnostics build).

test("text, navigation and opaque sections composite correctly over the rendered scene", async ({ page }) => {
  await gotoLab(page, "geometry");
  const viewport = page.viewportSize();
  await evidenceShot(page, "01-scene-a-behind-dom.jpg");

  // The scene is visible through the transparent scene window (compositor pixel, not only the framebuffer).
  const sceneX = Math.round(viewport.width * 0.62);
  const sceneY = Math.round(viewport.height * 0.5);
  expect(hue([...(await screenPixel(page, sceneX, sceneY)).slice(0, 3), 255])).toBe("orange");

  // DOM text over the scene stays on top and readable: its panel is what the pointer hits.
  const heading = page.getByRole("heading", { level: 1, name: "Render lab" });
  const headingBox = await heading.boundingBox();
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("h1")?.textContent, [headingBox.x + 10, headingBox.y + headingBox.height / 2]);
  expect(hit).toBe("Render lab");

  // The canvas never receives input and is not keyboard focusable or exposed to assistive technology.
  const canvasFacts = await page.evaluate(([x, y]) => {
    const canvas = document.querySelector("#scene-host canvas");
    const host = document.getElementById("scene-host");
    return {
      hitIsCanvas: document.elementFromPoint(x, y) === canvas,
      hostPointerEvents: getComputedStyle(host).pointerEvents,
      canvasPointerEvents: getComputedStyle(canvas).pointerEvents,
      tabIndex: canvas.tabIndex,
      ariaHidden: host.getAttribute("aria-hidden"),
      hostZ: Number(getComputedStyle(host).zIndex),
      mainZ: Number(getComputedStyle(document.getElementById("main")).zIndex),
      headerZ: Number(getComputedStyle(document.querySelector(".site-header")).zIndex),
    };
  }, [sceneX, sceneY]);
  expect(canvasFacts).toMatchObject({ hitIsCanvas: false, hostPointerEvents: "none", canvasPointerEvents: "none", tabIndex: -1, ariaHidden: "true" });
  expect(canvasFacts.hostZ).toBeLessThan(canvasFacts.mainZ);
  expect(canvasFacts.mainZ).toBeLessThan(canvasFacts.headerZ);

  // Global navigation is above the scene and clickable.
  const work = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "WORK", exact: true });
  const workBox = await work.boundingBox();
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.textContent, [workBox.x + workBox.width / 2, workBox.y + workBox.height / 2])).toBe("WORK");

  // Native scrolling still works; the opaque editorial section covers the scene behind it.
  await page.mouse.move(sceneX, sceneY);
  await page.mouse.wheel(0, viewport.height);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(viewport.height / 2);
  await page.getByRole("heading", { name: "Opaque editorial section" }).evaluate((element) => element.closest("section").scrollIntoView({ block: "center" }));
  const opaque = await page.locator(".render-lab__opaque").boundingBox();
  const coveredPixel = await screenPixel(page, Math.round(viewport.width * 0.62), Math.round(opaque.y + opaque.height / 2));
  expect(coveredPixel.slice(0, 3)).toEqual([245, 244, 240]); // Editorial White, not the scene
  expect(hue(await samplePixel(page))).toBe("orange"); // while the scene is still rendered behind it
  await evidenceShot(page, "03-opaque-section-covers-scene.jpg");

  await page.evaluate(() => window.scrollTo(0, 0));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

test("a modal dialog sits above the scene, traps focus and restores it", async ({ page }) => {
  await gotoLab(page, "replacement");
  const opener = page.getByRole("button", { name: "Open test dialog" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Test dialog" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
  const viewport = page.viewportSize();
  const box = await dialog.boundingBox();
  expect(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest("dialog")), [box.x + box.width / 2, box.y + box.height / 2])).toBe(true);
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [5, viewport.height - 5])).toBe("DIALOG"); // backdrop: page behind is inert
  await evidenceShot(page, "06-modal-above-scene.jpg");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("keyboard focus stays visible over the scene", async ({ page }) => {
  await gotoLab(page, "geometry");
  const link = page.getByRole("navigation", { name: "Diagnostic scenes" }).getByRole("link", { name: "replacement", exact: true });
  await link.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  const outline = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
  await evidenceShot(page, "07-focus-visible-over-scene.jpg", { clip: { x: 0, y: 0, width: 900, height: 720 } });
  await link.press("Enter");
  await waitForActive(page, SCENES.replacement);
});

test("scene B renders with its own camera and composition", async ({ page }) => {
  await gotoLab(page, "geometry");
  await labNavigate(page, "replacement");
  await waitForActive(page, SCENES.replacement);
  expect(hue(await samplePixel(page))).toBe("violet");
  await page.emulateMedia({ reducedMotion: "reduce" }); // stable screenshot of a static pose
  await evidenceShot(page, "02-scene-b-replacement.jpg");
});
