import { expect } from "vitest";
import { hostOf } from "../test-app";
import type { Pair } from "./fixture";
import { authorize } from "./oauth/authorization";
import type { replica } from "./replica";
import { exchange, invoke } from "./requests";

type Server = Awaited<ReturnType<typeof replica>>;

// Only return operations to the evidence collector. Credentials stay in this closure.
export async function staticGrant(original: Server, host: "acme" | "beta", cookie: string) {
  const issuer = "https://" + hostOf(host);
  const { error, ...code } = await authorize(original.fetch, cookie, "allow", { issuer });
  expect(error).toBeNull();
  const token = (server: Server, fields: Record<string, string>) =>
    exchange((url, init) => server.fetch(new URL(url, issuer), init), {
      ...fields,
      resource: issuer + "/api/mcp",
    });
  const response = await token(original, { ...code, grant_type: "authorization_code" });
  expect(response.status).toBe(200);
  const pair = (await response.json()) as Pair;
  const call = (server: Server, access = pair.access_token) =>
    invoke(server.fetch, access, { host });
  expect((await call(original)).status).toBe(200);
  expect(pair.refresh_token).toBeTruthy();
  return {
    issuer,
    call,
    refresh: (server: Server) =>
      token(server, { grant_type: "refresh_token", refresh_token: pair.refresh_token }),
  };
}
