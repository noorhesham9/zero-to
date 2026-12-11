import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

// Unit tests run in Node through the same Vite pipeline as the app (asset imports resolve
// exactly as in the build). Browser behaviour is covered by Playwright (tests/e2e).
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ["tests/unit/**/*.test.{ts,js}"],
      environment: "node",
    },
  }),
);
