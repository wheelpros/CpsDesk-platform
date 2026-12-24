import { expect } from "vitest";
import {
  ADMIN_SCOPES,
  FORM_DELETION_SCOPES,
  PAGE_SCOPES,
  IMAGE_SCOPES,
  READ_SCOPES,
  SHARED_SCOPES,
  TEAM_FORM_SCOPES,
  WRITE_SCOPES,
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
  const { config } = portal;
  const available: AccessScope[] = [
    ...READ_SCOPES,
    ...(config.MCP_CONFIRMED_CHANGES ? WRITE_SCOPES : []),
    ...(config.MCP_SHARED_CHANGES ? SHARED_SCOPES : []),
    ...(config.MCP_ADMIN_CHANGES ? ADMIN_SCOPES : []),
    ...(config.MCP_TEAM_FORMS ? TEAM_FORM_SCOPES : []),
    ...(config.MCP_FORM_DELETION ? FORM_DELETION_SCOPES : []),
    ...(config.MCP_PAGE_TOOLS ? PAGE_SCOPES : []),
    ...(config.MCP_IMAGE_LINKS ? IMAGE_SCOPES : []),
  ];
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
