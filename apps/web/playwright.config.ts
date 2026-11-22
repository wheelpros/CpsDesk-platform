import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests against the real API and a migrated, seeded database
 * (docker compose locally, a service container in CI). Playwright starts the
 * API and the web dev server unless they are already running. The "setup"
 * project signs in once per agency and saves the session for the others.
 */
const WEB_PORT = 5173;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "off",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM }
      : {},
  },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
    { name: "phone", use: { ...devices["Pixel 7"] }, dependencies: ["setup"] },
  ],
  webServer: [
    {
      command: "node ../api/dist/main.js",
      url: "http://127.0.0.1:3100/api/health",
      reuseExistingServer: !process.env.CI,
      // The suite signs in, and loads pages, far more often than a person would.
      env: { SIGN_IN_ATTEMPTS_PER_15_MIN: "1000", RATE_LIMIT_PER_MINUTE: "10000" },
    },
    {
      command: `vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
