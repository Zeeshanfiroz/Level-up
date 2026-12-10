import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig(base, {
  testDir: "./tests/performance",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: { trace: "off", screenshot: "off" },
});
