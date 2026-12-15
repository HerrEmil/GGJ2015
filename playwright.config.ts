import { defineConfig, devices } from "@playwright/test";

// GGJ2015 "Sand Grains" is a static point-n-click served from src/.
const PORT = 5051;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/playtest",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Local runs keep evidence a human can look at: an HTML report in
  // playwright-report/ (never auto-opened) and, under test-results/, a
  // screenshot per test plus a trace for any failure. CI is unchanged.
  reporter: process.env.CI ? [["list"]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: process.env.CI ? "on-first-retry" : "retain-on-failure",
    screenshot: process.env.CI ? "off" : "on",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `node tests/playtest/static-server.mjs src ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
});
