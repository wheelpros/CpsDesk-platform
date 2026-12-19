import { expect } from "vitest";
import { ACCESS_SCOPES, type AccessScope } from "@cpsdesk/contracts";
import { type McpFixture, type Pair } from "./fixture";
import { authorize } from "./oauth/authorization";
import { exchange, invoke } from "./requests";
import { allowApps, everyApp } from "./policy";

export async function staffConnection(
  fixture: McpFixture,
  access: AccessScope[] = [...ACCESS_SCOPES],
  cookie = fixture().cookie,
) {
  const { first, second, portal } = fixture();
  await allowApps(portal, everyApp, "demo", [...ACCESS_SCOPES]);
  const { error, ...proof } = await authorize(first.fetch, cookie, "allow", {
    scope: ["whoami", ...ACCESS_SCOPES].join(" "),
    access,
  });
  expect(error).toBeNull();
  const reply = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
  expect(reply.status).toBe(200);
  const token = ((await reply.json()) as Pair).access_token;
  return (options: Parameters<typeof invoke>[2]) => invoke(first.fetch, token, options);
}
