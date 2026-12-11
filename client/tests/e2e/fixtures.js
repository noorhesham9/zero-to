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

export const test = base.extend({
  guard: [
    async ({ page, baseURL }, use) => {
      const origin = new URL(baseURL).origin;
      const blocked = [];
      const failed = [];
      const pageErrors = [];

      await page.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:")) return route.fallback();
        blocked.push(`${route.request().method()} ${url}`);
        return route.abort("blockedbyclient");
      });
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("response", (response) => {
        if (response.url().startsWith(origin) && response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
      });
      page.on("requestfailed", (request) => {
        const url = request.url();
        // Media range requests are cancelled by the browser when the showreel closes.
        if (url.startsWith(origin) && !url.endsWith(".mp4")) failed.push(`failed ${url} ${request.failure()?.errorText}`);
      });

      const state = { blocked, failed, pageErrors };
      await use(state);

      expect(blocked, "unexpected external requests").toEqual([]);
      expect(failed, "failed local requests").toEqual([]);
      expect(pageErrors, "uncaught page errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
