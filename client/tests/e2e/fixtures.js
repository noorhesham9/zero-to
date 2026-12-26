import { test as base, expect } from "@playwright/test";

// Network guard for every browser test.
// - Requests to the local test server are allowed.
// - Every other request is aborted inside the browser and recorded, so no test can reach
//   the production Contact API, social sites or any other external origin.
// - Tests that need the contact endpoint install their own mock with page.route(), which
//   takes precedence over this guard (Playwright runs the most recently added route first).
// - Local requests that fail (4xx/5xx or network failure) are recorded too.
// After each test the fixture asserts that nothing external was attempted and nothing
// local failed, and that no uncaught page error occurred.

export const CONTACT_ENDPOINT = "https://zero-to.vercel.app/Api/v1/sendMessage";

// Phase 02.5: the Adaptive Quality Engine now sets the renderer's pixel ratio for every scene (on
// the SwiftShader test renderer, automatic quality is capped at Balanced, scale 0.65). The Phase
// 02.3 / 02.4 rendering, motion and hardware suites were written for the full pixel ratio, so they
// run with the manual Ultra preference: render scale 1 and the device ratio capped at 2, which is
// exactly the accepted Phase 02.3 policy. Their assertions are unchanged. Quality-driven pixel
// ratios are covered by the asset and quality suites (tests/e2e/assets/).
const PAGE_ICON = "/Zero-To-logoWhite.svg"; // index.html, <link rel="icon">
const QUALITY_PREFERENCE_KEY = "zero-to.experience.quality.v1";
const PINNED_ULTRA = /[\\/](rendering|motion)[\\/]|hardware-(gpu|composition)\.smoke\.js$/;

// The top-level suites cover the semantic site: routes, sections, forms, header and menu. Since the
// opening journey was integrated, "/" plays it whenever WebGL 2 exists, so these suites run without
// WebGL 2 and check the independent DOM fallback, whose content and header are unchanged. The journey
// itself needs a real GPU and is covered by scripts/verify-entrance.mjs and scripts/verify-journey.mjs.
const DOM_ONLY = /[\\/]e2e[\\/][\w-]+\.spec\.js$/;

export const test = base.extend({
  domOnly: [
    async ({ page }, use, testInfo) => {
      const off = DOM_ONLY.test(testInfo.file);
      if (off) await page.addInitScript(() => Object.defineProperty(window, "WebGL2RenderingContext", { value: undefined }));
      await use(off);
    },
    { auto: true },
  ],
  pinnedQuality: [
    async ({ page }, use, testInfo) => {
      const pinned = PINNED_ULTRA.test(testInfo.file);
      if (pinned) await page.addInitScript(([key]) => window.localStorage.setItem(key, "ultra"), [QUALITY_PREFERENCE_KEY]);
      await use(pinned ? "ultra" : null);
    },
    { auto: true },
  ],
  guard: [
    async ({ page, baseURL }, use) => {
      const origin = new URL(baseURL).origin;
      const blocked = [];
      const failed = [];
      const pageErrors = [];
      const icon = { loaded: false, cancelled: [] };

      await page.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:")) return route.fallback();
        blocked.push(`${route.request().method()} ${url}`);
        return route.abort("blockedbyclient");
      });
      page.on("pageerror", (error) => pageErrors.push(process.env.ZT_STACKS ? String(error.stack) : error.message));
      page.on("response", (response) => {
        if (response.url().startsWith(origin) && response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
      });
      page.on("requestfinished", (request) => {
        if (request.url() === origin + PAGE_ICON && request.resourceType() === "other") icon.loaded = true;
      });
      page.on("requestfailed", (request) => {
        const url = request.url();
        // The browser cancels media and image requests it no longer needs: video range requests
        // when the showreel closes, and in-flight artwork when a client-side navigation leaves the
        // page (net::ERR_ABORTED). Those cancellations are not failures; anything else is.
        // The same holds for the page icon (resource type "other"), but only if it loaded at another
        // moment of the same test: an icon that never loads is still reported below.
        if (url === origin + PAGE_ICON && request.resourceType() === "other" && request.failure()?.errorText === "net::ERR_ABORTED") {
          icon.cancelled.push(`failed ${url} net::ERR_ABORTED`);
          return;
        }
        const cancelled = request.failure()?.errorText === "net::ERR_ABORTED" && ["image", "media"].includes(request.resourceType());
        if (url.startsWith(origin) && !url.endsWith(".mp4") && !cancelled) failed.push(`failed ${url} ${request.failure()?.errorText}`);
      });

      const state = { blocked, failed, pageErrors };
      await use(state);

      if (!icon.loaded) failed.push(...icon.cancelled);
      expect(blocked, "unexpected external requests").toEqual([]);
      expect(failed, "failed local requests").toEqual([]);
      expect(pageErrors, "uncaught page errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
