import { defineConfig, devices } from "@playwright/test";

// Browser tests (Phase 02.1–02.3).
// Every test server is owned by Playwright on a dedicated port; reuseExistingServer is false, so a
// foreign process on a port makes the run fail instead of silently testing the wrong build.
//
//   4317  normal production build (`vite build`): the public site, no scene registered,
//         the renderer runtime must never be requested
//   4318  diagnostics build (`vite build --mode diagnostics`, output dist-diagnostics/):
//         the same application plus the render lab route and the three diagnostic scenes
//   4319  Vite development server: React StrictMode double effects (development only)
const PORT = 4317;
const DIAGNOSTICS_PORT = 4318;
const DEV_PORT = 4319;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DIAGNOSTICS_URL = `http://127.0.0.1:${DIAGNOSTICS_PORT}`;
const DEV_URL = `http://127.0.0.1:${DEV_PORT}`;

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
    { name: "chromium-desktop", testIgnore: /(rendering|hardware|motion|assets)[\\/]/, use: { ...devices["Desktop Chrome"] } },
    // Mobile viewport emulation in Chromium. Not a real-device or Safari test.
    { name: "chromium-mobile", testIgnore: /(rendering|hardware|motion|assets)[\\/]/, use: { ...devices["Pixel 7"] } },
    // Phase 02.3 renderer tests against the diagnostics build. Headless Chromium renders WebGL 2
    // with SwiftShader (software): functional verification, not GPU performance.
    {
      name: "rendering-desktop",
      testMatch: /rendering[\\/](lifecycle|layers|resources|recovery|scheduling)\.spec\.js/,
      use: { ...devices["Desktop Chrome"], baseURL: DIAGNOSTICS_URL },
    },
    {
      name: "rendering-mobile",
      testMatch: /rendering[\\/]mobile\.spec\.js/,
      use: { ...devices["Pixel 7"], baseURL: DIAGNOSTICS_URL },
    },
    // Phase 02.4 motion, interaction and hybrid composition tests (diagnostics build).
    {
      name: "motion-desktop",
      testMatch: /motion[\\/](unified|scroll|hold|composition|transitions|stress|fallback|sampling)\.spec\.js/,
      use: { ...devices["Desktop Chrome"], baseURL: DIAGNOSTICS_URL },
    },
    {
      name: "motion-mobile",
      testMatch: /motion[\\/]mobile\.spec\.js/,
      use: { ...devices["Pixel 7"], baseURL: DIAGNOSTICS_URL },
    },
    // Phase 02.5 asset loading, ownership, adaptive quality and integration tests (diagnostics build).
    {
      name: "assets-desktop",
      testMatch: /assets[\\/](loading|quality|quality-hardening|transition-quality|journey|integration|stress)\.spec\.js/,
      use: { ...devices["Desktop Chrome"], baseURL: DIAGNOSTICS_URL },
    },
    {
      name: "assets-mobile",
      testMatch: /assets[\\/]mobile\.spec\.js/,
      use: { ...devices["Pixel 7"], baseURL: DIAGNOSTICS_URL },
    },
    {
      // WebGL switched off in the browser itself (not an injected failure).
      name: "rendering-webgl-disabled",
      testMatch: /rendering[\\/]webgl-disabled\.spec\.js/,
      use: { ...devices["Desktop Chrome"], baseURL: DIAGNOSTICS_URL, launchOptions: { args: ["--disable-webgl", "--disable-webgl2"] } },
    },
    // Evidence capture only (screenshots, JSON, a short recording): enabled by ZT_EVIDENCE_DIR.
    ...(process.env.ZT_EVIDENCE_DIR
      ? [{
          name: "rendering-evidence",
          testMatch: /(rendering|motion|assets)[\\/]evidence\.recording\.js|assets[\\/]journey\.spec\.js/,
          use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 }, baseURL: DIAGNOSTICS_URL, video: { mode: "on", size: { width: 1280, height: 720 } } },
        }]
      : []),
    // Hardware GPU smoke test (Phase 02.4), opt-in: ZT_HARDWARE_GPU=1. Installed Google Chrome,
    // headed, temporary profile, default GPU settings. Opens real browser windows.
    ...(process.env.ZT_HARDWARE_GPU
      ? [{
          name: "hardware-gpu-chrome",
          testMatch: /hardware[\\/]hardware-(gpu|composition|assets|quality)\.smoke\.js/,
          use: {
            ...devices["Desktop Chrome"], channel: "chrome", headless: false, viewport: { width: 1280, height: 720 }, baseURL: DIAGNOSTICS_URL,
            // Playwright normally keeps hidden and occluded pages running; drop only those automation
            // defaults so Chrome backgrounds a hidden page like a normal browser. No GPU flags are added.
            launchOptions: { ignoreDefaultArgs: ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling"] },
          },
        }]
      : []),
    {
      name: "rendering-strict-mode-dev",
      testMatch: /(rendering|motion)[\\/]strict-mode\.spec\.js/,
      use: { ...devices["Desktop Chrome"], baseURL: DEV_URL },
    },
  ],
  webServer: [
    {
      command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      command: `npx vite build --mode diagnostics --outDir dist-diagnostics && npx vite preview --mode diagnostics --outDir dist-diagnostics --host 127.0.0.1 --port ${DIAGNOSTICS_PORT} --strictPort`,
      url: DIAGNOSTICS_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      command: `npx vite --host 127.0.0.1 --port ${DEV_PORT} --strictPort`,
      url: DEV_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
  ],
});
