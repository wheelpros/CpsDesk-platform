import { afterAll, beforeAll } from "vitest";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "./test-app";

/**
 * The API with both demo agencies and a director signed in to each, for the
 * isolation tests. Call it once at the top of the file.
 */
export function twoAgencies(options: Parameters<typeof startTestApp>[0] = {}) {
  let testApp: TestApp;
  const cookies: Record<string, string> = {};

  beforeAll(async () => {
    testApp = await startTestApp(options);
    cookies.acme = await signIn(testApp.app, "acme");
    cookies.beta = await signIn(testApp.app, "beta");
  }, 120_000);

  afterAll(async () => {
    await testApp?.close();
  });

  /** A request from a signed-in director's browser on that host. */
  function call(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    url: string,
    hostName: string,
    payload?: object,
  ) {
    const subdomain = hostName.split(".")[0]!;
    const headers = {
      host: hostName,
      origin: originOf(subdomain),
      cookie: cookies[subdomain] ?? "",
    };
    return testApp.app.inject({ method, url, headers, payload });
  }

  async function clientsOf(
    subdomain: string,
  ): Promise<{ id: string; name: string; ownerEmail: string | null }[]> {
    return (await call("GET", "/api/clients", hostOf(subdomain))).json().items;
  }

  return {
    get testApp() {
      return testApp;
    },
    cookies,
    call,
    clientsOf,
  };
}
