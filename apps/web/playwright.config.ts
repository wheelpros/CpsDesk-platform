import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";
import { serverKey, serverKeyHash } from "./e2e/support/server-to-server";

/*
 * End-to-end tests against the real API and a migrated, seeded database
 * (Docker Compose locally and in CI). Playwright starts the
 * API and the web dev server unless they are already running. The "setup"
 * project signs in once per agency and saves the session for the others.
 */
// Another port lets a second copy of the app run beside a dev server already on 5173.
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 5173);
// The same app and database again with two-step sign-in on, for e2e/two-step only.
const TWO_STEP_API_PORT = Number(process.env.E2E_TWO_STEP_API_PORT ?? 3110);
const TWO_STEP_WEB_PORT = WEB_PORT + 10;
// And again as a demo site that gives out private demos, with its keeper, for e2e/demo only.
const DEMO_API_PORT = Number(process.env.E2E_DEMO_API_PORT ?? 3120);
const DEMO_KEEPER_PORT = DEMO_API_PORT + 1;
const DEMO_WEB_PORT = WEB_PORT + 20;
// And once more as the sales desk, for e2e/sales only.
const SALES_API_PORT = Number(process.env.E2E_SALES_API_PORT ?? 3130);
const SALES_WEB_PORT = WEB_PORT + 30;

// The suite signs in, and loads pages, far more often than a person would.
const API_LIMITS = { SIGN_IN_ATTEMPTS_PER_15_MIN: "1000", RATE_LIMIT_PER_MINUTE: "10000" };

const DEMO_SITE_URL = `http://{subdomain}.cpsdesk.localhost:${DEMO_WEB_PORT}`;
const DEMO_SITE = {
  ...API_LIMITS,
  DEMO_MODE: "true",
  DEMO_LINKS: "true",
  DEMO_SUBDOMAIN: "acme",
  DEMO_DESK_KEY_HASH: serverKeyHash("demo site"),
  WEB_URL_TEMPLATE: DEMO_SITE_URL,
};

const SALES_DESK = {
  ...API_LIMITS,
  API_PORT: String(SALES_API_PORT),
  SALES_DESK: "true",
  DEMO_REQUESTS_KEY_HASH: serverKeyHash("requests"),
  DEMO_SITE_URL: DEMO_SITE_URL.replace("{subdomain}", DEMO_SITE.DEMO_SUBDOMAIN),
  DEMO_SITE_KEY: serverKey("demo site"),
};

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
      env: API_LIMITS,
    },
    {
      command: "node ../api/dist/main.js",
      url: `http://127.0.0.1:${TWO_STEP_API_PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
      env: {
        ...API_LIMITS,
        API_PORT: String(TWO_STEP_API_PORT),
        TWO_STEP_SECRET: randomBytes(32).toString("base64"),
      },
    },
    {
      command: `vite --port ${TWO_STEP_WEB_PORT} --strictPort`,
      url: `http://localhost:${TWO_STEP_WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: {
        API_TARGET: `http://127.0.0.1:${TWO_STEP_API_PORT}`,
        VITE_CACHE_DIR: "node_modules/.vite-two-step",
      },
    },
    {
      command: "node ../api/dist/main.js",
      url: `http://127.0.0.1:${DEMO_API_PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
      env: { ...DEMO_SITE, API_PORT: String(DEMO_API_PORT) },
    },
    {
      command: "node ../api/dist/cli/demo-keeper.js",
      url: `http://127.0.0.1:${DEMO_KEEPER_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: { ...DEMO_SITE, API_PORT: String(DEMO_KEEPER_PORT) },
    },
    {
      command: `vite --port ${DEMO_WEB_PORT} --strictPort`,
      url: `http://localhost:${DEMO_WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: {
        API_TARGET: `http://127.0.0.1:${DEMO_API_PORT}`,
        VITE_CACHE_DIR: "node_modules/.vite-demo",
      },
    },
    {
      command: "node --import ./e2e/support/localhost-names.mjs ../api/dist/main.js",
      url: `http://127.0.0.1:${SALES_API_PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
      env: SALES_DESK,
    },
    {
      command: `vite --port ${SALES_WEB_PORT} --strictPort`,
      url: `http://localhost:${SALES_WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: {
        API_TARGET: `http://127.0.0.1:${SALES_API_PORT}`,
        VITE_CACHE_DIR: "node_modules/.vite-sales",
      },
    },
    {
      command: `vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
