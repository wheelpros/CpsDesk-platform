import type { SignInEvent } from "../src/events.js";
import { hashPortalKey, newPortalKey } from "../src/portals/portal-key.js";
import { server } from "../src/server.js";
import { FakeGoogle } from "../src/testing/fake-google.js";

export const HOST = "login.example";
export const keys = { alpha: newPortalKey(), beta: newPortalKey() };
export type PortalName = keyof typeof keys;

export const person = {
  subject: "1234",
  email: "person@example.com",
  emailVerified: true,
  name: "Pat Person",
};

export function startService() {
  const google = new FakeGoogle();
  const events: SignInEvent[] = [];
  const app = server({
    publicUrl: `https://${HOST}`,
    google,
    portals: (["alpha", "beta"] as const).map((id) => ({
      id,
      origin: `https://portal.${id}.example`,
      keyHash: hashPortalKey(keys[id]),
    })),
    report: (event) => events.push(event),
  });
  const get = (path: string, query: Record<string, string> = {}, host = HOST) =>
    app.inject({ url: path, query, headers: { host } });
  const redeem = (portal: string, code: string, codeVerifier: string, key?: string) =>
    app.inject({
      method: "POST",
      url: "/token",
      headers: { host: HOST, ...(key && { authorization: `Bearer ${key}` }) },
      payload: { portal, code, codeVerifier },
    });
  return { app, google, events, get, redeem };
}
