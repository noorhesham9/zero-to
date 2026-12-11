import { defineConfig, devices } from "@playwright/test";

// Browser smoke tests for the retained Phase 02.0 baseline (Phase 02.1).
// The test server is owned by Playwright: it builds the current sources and serves the
// production preview on a dedicated port. reuseExistingServer is false, so a foreign
// process on the port makes the run fail instead of silently testing the wrong build.
const PORT = 4317;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    // Mobile viewport emulation in Chromium. Not a real-device or Safari test.
    { name: "chromium-mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
