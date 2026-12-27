import type { GoogleIdentity } from "../../../src/core/auth/google/google-identity";
import { codeFor } from "./fake-google";
import { freshAddress, hostOf, originOf, type TestApp } from "./test-app";

/** One browser on one agency's address. It keeps its cookies, and goes to "Google" and back. */
export function browserAt(testApp: TestApp, subdomain: string) {
  const cookies = new Map<string, string>();

  async function open(path: string, payload?: object) {
    const response = await testApp.app.inject({
      method: payload ? "POST" : "GET",
      url: path,
      headers: {
        host: hostOf(subdomain),
        ...(payload && { origin: originOf(subdomain) }),
        cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
      },
      payload,
      remoteAddress: freshAddress(),
    });
    for (const { name, value } of response.cookies)
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    return response;
  }

  /** The person agrees at Google. Answers the page they end up on. */
  async function returnFrom(google: string, person: Partial<GoogleIdentity>): Promise<string> {
    const { state, nonce } = Object.fromEntries(new URL(google).searchParams);
    const code = codeFor({
      subject: `google-${person.email}`,
      emailVerified: true,
      nonce,
      ...person,
    });
    const back = await open(
      `/api/auth/google/callback?${new URLSearchParams({ state: state!, code })}`,
    );
    const next = new URL(back.headers.location as string);
    if (!next.pathname.startsWith("/api/")) return next.pathname + next.search;
    return (await open(next.pathname + next.search)).headers.location as string;
  }

  async function continueWithGoogle(person: Partial<GoogleIdentity>): Promise<string> {
    const start = await open("/api/auth/google/start");
    return returnFrom(start.headers.location as string, person);
  }

  return { cookies, open, returnFrom, continueWithGoogle };
}
