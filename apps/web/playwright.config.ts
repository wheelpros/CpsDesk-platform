import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests against the real API and a migrated, seeded database
 * (docker compose locally, a service container in CI). Playwright starts the
 * API and the web dev server unless they are already running.
 */
const WEB_PORT = 5173;

export default defineConfig({
  testDir: "e2e",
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
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "node ../api/dist/main.js",
      url: "http://127.0.0.1:3100/api/health",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});

export const agencyUrl = (subdomain: string, path = "/") =>
  `http://${subdomain}.cpsdesk.localhost:${WEB_PORT}${path}`;
