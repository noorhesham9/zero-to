import { describe, expect, it } from "vitest";
import tokensCss from "../../src/styles/tokens.css?raw";

// Design tokens (Phase 02.2). Reads the real stylesheet, resolves var() references per theme
// and checks the exact palette and WCAG 2.2 contrast ratios of the declared pairs.
// Passing these checks is NOT a claim of full WCAG conformance.

const PALETTE = {
  "--zt-origin-black": "#08090D",
  "--zt-editorial-white": "#F5F4F0",
  "--zt-signature-cobalt": "#3155FF",
  "--zt-dimension-violet": "#A89AF5",
  "--zt-creative-orange": "#FF7548",
  "--zt-energy-lime": "#C9FF38",
};

function block(selector: string): Record<string, string> {
  const pattern = new RegExp(`(?:^|\\n)${selector.replace(/[[\]"=]/g, "\\$&")}[^{]*\\{([^}]*)\\}`, "g");
  const props: Record<string, string> = {};
  for (const match of tokensCss.matchAll(pattern)) {
    for (const [, name, value] of match[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) props[name] = value.trim();
  }
  return props;
}

const root = block(":root");
const theme = (name: string) => {
  const scope = { ...root, ...block(name === "origin" ? ":root,\n[data-theme=\"origin\"]" : `[data-theme="${name}"]`) };
  const resolve = (value: string): string => {
    const ref = value.match(/^var\((--[\w-]+)\)$/);
    return ref ? resolve(scope[ref[1]]) : value;
  };
  return (token: string) => resolve(scope[token]);
};

const luminance = (hex: string) => {
  const [r, g, b] = hex.replace("#", "").match(/../g)!.map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("colour primitives", () => {
  it("declares the six approved palette values exactly", () => {
    for (const [token, hex] of Object.entries(PALETTE)) expect(root[token]).toBe(hex);
  });
});

describe.each(["origin", "editorial", "cobalt"])("theme %s", (name) => {
  const t = theme(name);
  const required = ["--color-bg", "--color-surface", "--color-fg", "--color-fg-secondary", "--color-fg-muted", "--color-border",
    "--color-border-strong", "--color-accent", "--color-accent-text", "--color-interactive-bg", "--color-interactive-fg",
    "--color-focus", "--color-disabled-fg", "--color-error", "--color-success", "--color-overlay", "--color-dialog-bg",
    "--color-selection-bg", "--color-selection-fg", "--color-link", "--color-link-hover"];

  it("defines every semantic token", () => {
    for (const token of required) expect(t(token), token).toMatch(/^(#[0-9A-Fa-f]{6}|rgb\(.+\))$/);
  });

  it.each([
    ["--color-fg", "--color-bg", 4.5], ["--color-fg", "--color-surface", 4.5],
    ["--color-fg-secondary", "--color-bg", 4.5], ["--color-fg-muted", "--color-bg", 4.5], ["--color-fg-muted", "--color-surface", 4.5],
    ["--color-accent-text", "--color-bg", 4.5], ["--color-link", "--color-bg", 4.5], ["--color-link-hover", "--color-bg", 4.5],
    ["--color-error", "--color-bg", 4.5], ["--color-success", "--color-bg", 4.5],
    ["--color-interactive-fg", "--color-interactive-bg", 4.5], ["--color-selection-fg", "--color-selection-bg", 4.5],
    ["--color-focus", "--color-bg", 3], ["--color-border-strong", "--color-bg", 3], ["--color-interactive-bg", "--color-bg", 3],
  ])("%s on %s ≥ %s:1", (fg, bg, minimum) => {
    expect(contrast(t(fg), t(bg))).toBeGreaterThanOrEqual(minimum);
  });
});

describe("other tokens", () => {
  it("defines the typography role scale with fluid clamps", () => {
    for (const role of ["display", "hero", "section", "project", "subheading", "body-large", "body", "supporting", "interactive", "caption", "technical"]) {
      expect(root[`--type-${role}`], role).toMatch(/^clamp\(/);
    }
    expect(root["--type-display"]).toContain("15rem"); // 240 px max
    expect(root["--type-hero"]).toContain("11.25rem"); // 180 px max
    expect(root["--type-section"]).toContain("7.5rem"); // 120 px max
    expect(root["--type-project"]).toContain("6rem"); // 96 px max
    expect(root["--type-body"]).toMatch(/^clamp\(1rem, .*1\.25rem\)$/); // 16–20 px
    expect(root["--type-technical"]).toMatch(/^clamp\(0\.6875rem, .*0\.8125rem\)$/); // 11–13 px
  });

  it("uses system font stacks only (no web fonts)", () => {
    expect(tokensCss).not.toMatch(/@font-face|@import|fonts\.googleapis|url\(/);
  });

  it("defines spacing, layout, layering and motion tokens", () => {
    for (const token of ["--space-1", "--space-10", "--gutter", "--section-space", "--container-max", "--reading-width", "--radius-pill",
      "--control-height", "--touch-target", "--safe-top", "--z-scene", "--z-content", "--z-navigation", "--z-menu", "--duration-base"]) {
      expect(root[token], token).toBeTruthy();
    }
    const z = (token: string) => Number(root[token]);
    expect(z("--z-scene")).toBeLessThan(z("--z-content"));
    expect(z("--z-content")).toBeLessThan(z("--z-navigation"));
    expect(z("--z-navigation")).toBeLessThan(z("--z-menu"));
  });
});
