import { chromium, type Browser } from "@playwright/test";
import { beforeAll, afterAll } from "vitest";
import { replica } from "../api/support/mcp/replica";
import { allowApps } from "../api/support/mcp/policy";
import { signIn, startTestApp, type TestApp } from "../api/support/test-app";
export function consentFixture() {
  let portal: TestApp;
  let server: Awaited<ReturnType<typeof replica>>;
  let browser: Browser;
  let cookie: string;
  beforeAll(async () => {
    portal = await startTestApp({ pilot: true, redis: true });
    await allowApps(portal);
    server = await replica(portal);
    cookie = await signIn(portal.app, "demo");
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM,
      args: [
        "--no-proxy-server",
        "--host-resolver-rules=MAP *:443 127.0.0.1:" + server.port + ",MAP * ~NOTFOUND",
      ],
    });
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    await portal?.close();
  });

  return async (locale: string, phone: boolean) => {
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      locale,
      colorScheme: phone ? "dark" : "light",
      viewport: phone ? { width: 360, height: 780 } : { width: 1280, height: 800 },
    });

    return { context, cookie, server };
  };
}
