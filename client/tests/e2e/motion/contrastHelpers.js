import { expect } from "../fixtures.js";

// Phase 02.4A — visual fallback verification on what is actually on screen (compositor output).
// Contrast is measured, not inferred: the effective background is the most frequent colour of a
// screenshot region, the foreground is the element's computed colour, and the painted foreground
// is the screen colour that contrasts most with that background. WCAG relative luminance and
// contrast ratio formulas; targets used: 4.5:1 ordinary text, 3:1 large text, 3:1 non-text
// controls and focus indicators. These are targeted checks, not a WCAG conformance claim.

const channel = (value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};
const parseRgb = (css) => css.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/** Histogram of a screen region: most frequent colour, share of near-white pixels, colour list. */
export async function regionColours(page, box) {
  const clip = { x: Math.max(0, Math.round(box.x)), y: Math.max(0, Math.round(box.y)), width: Math.max(1, Math.round(box.width)), height: Math.max(1, Math.round(box.height)) };
  const png = await page.screenshot({ clip });
  return page.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
    context.drawImage(bitmap, 0, 0);
    const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const counts = new Map();
    let white = 0;
    for (let i = 0; i < data.length; i += 4) {
      const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235) white += 1;
    }
    const total = data.length / 4;
    const colours = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ rgb: [(key >> 16) & 255, (key >> 8) & 255, key & 255], count }));
    return { total, whiteShare: white / total, mode: colours[0].rgb, modeShare: colours[0].count / total, colours: colours.slice(0, 400) };
  }, png.toString("base64"));
}

/** Effective contrast of an element's text (or non-text paint) against what is behind it on screen. */
export async function measureContrast(page, locator, { pad = 0 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  const fg = parseRgb(await locator.evaluate((element) => getComputedStyle(element).color));
  const region = await regionColours(page, { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 });
  const bg = region.mode;
  // Painted foreground: the most contrasting colour covering at least 0.5% of the region.
  const painted = region.colours.filter((c) => c.count >= region.total * 0.005).reduce((best, c) => (contrast(c.rgb, bg) > contrast(best, bg) ? c.rgb : best), bg);
  return {
    background: hex(bg),
    foreground: hex(fg),
    painted: hex(painted),
    computedRatio: contrast(fg, bg),
    paintedRatio: contrast(painted, bg),
    whiteShare: Math.round(region.whiteShare * 1000) / 1000,
  };
}

/** Contrast of the keyboard focus ring (lime or cobalt outline) against the background around it. */
export async function measureFocusRing(page, locator) {
  const box = await locator.boundingBox();
  const ring = parseRgb(await locator.evaluate((element) => getComputedStyle(element).outlineColor));
  const region = await regionColours(page, { x: box.x - 10, y: box.y - 10, width: box.width + 20, height: box.height + 20 });
  const near = region.colours.filter((c) => c.rgb.every((v, i) => Math.abs(v - ring[i]) < 24)).reduce((n, c) => n + c.count, 0);
  return { ring: hex(ring), background: hex(region.mode), ratio: contrast(ring, region.mode), ringPixels: near, outlineStyle: await locator.evaluate((element) => getComputedStyle(element).outlineStyle) };
}

/** An empty area of the composition section (no text, away from the sphere's path). */
export async function emptySectionArea(page) {
  const section = await page.locator(".hc-section").boundingBox();
  const viewport = page.viewportSize();
  const top = Math.max(section.y, 0);
  const bottom = Math.min(section.y + section.height, viewport.height);
  return { x: section.x + section.width * 0.55, y: top + (bottom - top) * 0.78, width: section.width * 0.35, height: (bottom - top) * 0.12 };
}

/** The composition section's text and controls meet the targets and nothing paints white behind them. */
export async function expectReadableComposition(page, label) {
  const results = {};
  const area = await emptySectionArea(page);
  const empty = await regionColours(page, area);
  results.emptyArea = { background: hex(empty.mode), whiteShare: Math.round(empty.whiteShare * 1000) / 1000 };
  expect(empty.whiteShare, `${label}: no white surface behind the section`).toBeLessThan(0.01);
  expect(luminance(empty.mode), `${label}: section background keeps the dark origin theme`).toBeLessThan(0.05);

  const section = page.locator(".hc-section");
  results.headlineFront = await measureContrast(page, page.getByTestId("hc-front"));
  results.headlineBehind = await measureContrast(page, page.getByTestId("hc-behind"));
  results.label = await measureContrast(page, section.locator(".motion-lab__label"));
  results.playButton = await measureContrast(page, section.getByRole("button", { name: "Play forward" }));
  results.reverseButton = await measureContrast(page, section.getByRole("button", { name: "Reverse" }));
  results.progressLabel = await measureContrast(page, section.getByText("Progress", { exact: true }));
  results.slider = await measureContrast(page, section.getByRole("slider"));
  for (const key of ["headlineFront", "headlineBehind"]) {
    expect(results[key].computedRatio, `${label}: ${key} large text ≥ 3:1`).toBeGreaterThanOrEqual(3);
    expect(results[key].paintedRatio, `${label}: ${key} painted ≥ 3:1`).toBeGreaterThanOrEqual(3);
  }
  for (const key of ["label", "playButton", "reverseButton", "progressLabel"]) {
    expect(results[key].computedRatio, `${label}: ${key} text ≥ 4.5:1`).toBeGreaterThanOrEqual(4.5);
    expect(results[key].paintedRatio, `${label}: ${key} painted ≥ 4.5:1`).toBeGreaterThanOrEqual(4.5);
  }
  expect(results.slider.paintedRatio, `${label}: slider (non-text control) ≥ 3:1`).toBeGreaterThanOrEqual(3);
  return results;
}

/** Keyboard focus on a control of the section: a visible ring that meets 3:1. */
export async function expectVisibleFocus(page, label) {
  const play = page.locator(".hc-section").getByRole("button", { name: "Play forward" });
  const reverse = page.locator(".hc-section").getByRole("button", { name: "Reverse" });
  await reverse.focus();
  await page.keyboard.press("Shift+Tab"); // keyboard modality: :focus-visible
  await expect(play).toBeFocused();
  const ring = await measureFocusRing(page, play);
  expect(ring.outlineStyle, `${label}: focus outline drawn`).not.toBe("none");
  expect(ring.ringPixels, `${label}: focus ring pixels on screen`).toBeGreaterThan(40);
  expect(ring.ratio, `${label}: focus ring ≥ 3:1`).toBeGreaterThanOrEqual(3);
  await page.keyboard.press("Tab");
  return ring;
}

/**
 * Watch every compositor frame (CDP screencast) while `action` runs and report the largest share of
 * near-white pixels in the given client-space area. Catches white intermediate frames that a single
 * screenshot taken before or after would miss.
 */
export async function maxWhiteDuring(page, area, action) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", (frame) => {
    frames.push({ data: frame.data, metadata: frame.metadata });
    cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  try {
    await action();
  } finally {
    await page.waitForTimeout(150);
    await cdp.send("Page.stopScreencast").catch(() => {});
    await cdp.detach().catch(() => {});
  }
  const shares = await page.evaluate(async ({ frames: list, area: a }) => {
    const out = [];
    for (const frame of list) {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${frame.data}`)).blob());
      const scale = bitmap.width / frame.metadata.deviceWidth;
      const x = Math.round(a.x * scale);
      const y = Math.round((a.y - (frame.metadata.offsetTop ?? 0)) * scale);
      const w = Math.max(1, Math.round(a.width * scale));
      const h = Math.max(1, Math.round(a.height * scale));
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
      context.drawImage(bitmap, 0, 0);
      const data = context.getImageData(x, y, w, h).data;
      let white = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235) white += 1;
      out.push(white / (data.length / 4));
    }
    return out;
  }, { frames, area });
  return { frames: shares.length, maxWhiteShare: Math.round(Math.max(0, ...shares) * 1000) / 1000 };
}
