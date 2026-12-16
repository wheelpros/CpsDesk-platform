import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests against the real API and a migrated, seeded database
 * (Docker Compose locally and in CI). Playwright starts the
 * API and the web dev server unless they are already running. The "setup"
 * project signs in once per agency and saves the session for the others.
 */
// Another port lets a second copy of the app run beside a dev server already on 5173.
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 5173);

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  // Keep test-level sharding, but serialize writes to each CI shard's seeded database.
  fullyParallel: true,
  ...(process.env.CI ? { workers: 1, forbidOnly: true, failOnFlakyTests: true } : {}),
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
      url: process.env.E2E_API_HEALTH ?? "http://127.0.0.1:3100/api/health",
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
