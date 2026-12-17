import { expect } from "vitest";
import {
  WRITE_SCOPES,
  ACCESS_SCOPES,
  READ_SCOPES,
  SHARED_SCOPES,
  type AccessScope,
} from "@cpsdesk/contracts";
import { type McpFixture, type Pair } from "./fixture";
import { authorize } from "./oauth/authorization";
import { exchange, invoke } from "./requests";
import { allowApps, everyApp } from "./policy";

export async function staffConnection(
  fixture: McpFixture,
  access: AccessScope[] = [...READ_SCOPES],
  cookie = fixture().cookie,
) {
  const { first, second, portal } = fixture();
  const available = portal.config.MCP_ADMIN_CHANGES
    ? ACCESS_SCOPES
    : portal.config.MCP_SHARED_CHANGES
      ? [...READ_SCOPES, ...WRITE_SCOPES, ...SHARED_SCOPES]
      : portal.config.MCP_CONFIRMED_CHANGES
        ? [...READ_SCOPES, ...WRITE_SCOPES]
        : READ_SCOPES;
  await allowApps(portal, everyApp, "demo", [...available]);
  const { error, ...proof } = await authorize(first.fetch, cookie, "allow", {
    scope: ["whoami", ...available].join(" "),
    access,
  });
  expect(error).toBeNull();
  const reply = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
  expect(reply.status).toBe(200);
  const token = ((await reply.json()) as Pair).access_token;
  return (options: Parameters<typeof invoke>[2], otherReplica = false) =>
    invoke(otherReplica ? second.fetch : first.fetch, token, options);
}
