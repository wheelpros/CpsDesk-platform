import { chromium, type Browser, type Route } from "@playwright/test";
import { afterAll, beforeAll } from "vitest";
import type { Gateway } from "../src/testing/gateway.js";

export function launch() {
  let browser: Browser;
  beforeAll(async () => {
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM,
      args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND"],
    });
  });
  afterAll(async () => {
    await browser?.close();
  });
  return () => browser;
}

/** Serves the gateway's own responses, so the browser applies its real headers and cookies. */
export async function relay(gateway: Gateway, route: Route) {
  const req = route.request();
  const url = new URL(req.url());
  const reply = await gateway.web.inject({
    method: req.method() as "GET" | "POST",
    url: url.pathname + url.search,
    headers: { ...(await req.allHeaders()), host: url.host },
    payload: req.postData() ?? undefined,
  });
  const headers = Object.fromEntries(
    Object.entries(reply.headers).map(([name, value]) => [name, [value].flat().join("\n")]),
  );
  return route.fulfill({ status: reply.statusCode, headers, body: reply.rawPayload });
}
