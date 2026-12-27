import type { DemoRequestPage, NewDemoRequest } from "@cpsdesk/contracts";
import { hashToken, newToken } from "../../../../src/core/auth/tokens";
import type { AppConfig } from "../../../../src/config";
import { freshAddress, hostOf, originOf, signIn, startTestApp } from "../../support/test-app";

type Method = "GET" | "POST" | "PUT" | "DELETE";

/** The agency that plays the sales desk; "beta" is another agency on the same server. */
export const DESK = "acme";

export const visitor = {
  name: "Layla Haddad",
  company: "Haddad Legal",
  email: "Layla@Haddad.example",
  phone: "020 7946 0101",
  businessType: "law_firm",
  message: "Can our clients follow their cases online?",
} satisfies Partial<NewDemoRequest>;

export type SalesDesk = Awaited<ReturnType<typeof startSalesDesk>>;

/** A running sales desk, with the ways its pages and the website's server talk to it. */
export async function startSalesDesk(settings: Partial<AppConfig> = {}) {
  const requestsKey = newToken();
  const testApp = await startTestApp({
    salesDesk: { DEMO_REQUESTS_KEY_HASH: hashToken(requestsKey), ...settings },
  });
  const cookies = {
    [DESK]: await signIn(testApp.app, DESK),
    beta: await signIn(testApp.app, "beta"),
  };
  /** A request as a page at that address would send it, signed in as its Director. */
  const ask = (method: Method, url: string, payload?: object, subdomain = DESK) =>
    testApp.app.inject({
      method,
      url,
      payload,
      remoteAddress: freshAddress(),
      headers: {
        host: hostOf(subdomain),
        origin: originOf(subdomain),
        cookie: cookies[subdomain as keyof typeof cookies] ?? "",
      },
    });
  return {
    ...testApp,
    requestsKey,
    ask,
    /** Hands over a form as the website's server does. */
    send: (request: object = visitor, headers: Record<string, string> = {}) =>
      testApp.app.inject({
        method: "POST",
        url: "/api/sales/intake",
        payload: request,
        remoteAddress: freshAddress(),
        headers: { host: hostOf(DESK), authorization: `Bearer ${requestsKey}`, ...headers },
      }),
    list: async (query = "") =>
      (await ask("GET", `/api/sales/requests${query}`)).json<DemoRequestPage>(),
  };
}
