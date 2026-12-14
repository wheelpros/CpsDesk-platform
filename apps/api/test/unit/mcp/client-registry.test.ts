import { expect, it } from "vitest";
import { createStaticRegistry, registry } from "../../../src/modules/oauth/clients";
import { serverDocument } from "../../../src/modules/oauth/discovery/discovery";
import { providerConfig } from "../../../src/modules/oauth/provider/provider-config";

const profile = { id: "approved-app", name: "Example" };
const registration = {
  clientId: "oauth-only",
  applicationId: profile.id,
  redirectUris: ["https://example.test/callback"],
};

it("keeps policy keys separate from exact protocol identifiers", () => {
  const catalog = createStaticRegistry([profile], [registration]);
  expect(catalog.resolveClient("oauth-only")).toMatchObject(registration);
  expect(catalog.resolveClient(profile.id)).toBeUndefined();
  expect(catalog.hasApplication(profile.id)).toBe(true);
  expect(catalog.hasApplication(registration.clientId)).toBe(false);
  for (const id of [undefined, null, {}, ["oauth-only"], "OAUTH-ONLY", "oauth-only ", "Example"]) {
    expect(catalog.resolveClient(id)).toBeUndefined();
    expect(catalog.hasApplication(id)).toBe(false);
  }
});

it("rejects ambiguous or incomplete static grant mappings", () => {
  const other = { id: "other", name: "Other" };
  expect(() => createStaticRegistry([profile, profile], [registration])).toThrow(
    "Duplicate application ID",
  );
  expect(() => createStaticRegistry([profile], [])).toThrow("Missing static registration");
  expect(() => createStaticRegistry([other], [registration])).toThrow("Unknown application ID");
  expect(() =>
    createStaticRegistry([profile], [registration, { ...registration, clientId: "alias" }]),
  ).toThrow("Multiple clients for one application");
  expect(() =>
    createStaticRegistry(
      [profile, other],
      [registration, { ...registration, applicationId: other.id }],
    ),
  ).toThrow("Duplicate OAuth client ID");
});

it("keeps the two existing public clients and their exact callbacks", () => {
  const configured = providerConfig("test").clients;
  const common = {
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
  };
  expect(configured).toEqual([
    {
      ...common,
      client_id: "cpsdesk-chatgpt",
      client_name: "ChatGPT",
      redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
    },
    {
      ...common,
      client_id: "cpsdesk-claude",
      client_name: "Claude",
      redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
    },
  ]);
  expect(registry.resolveClient("https://chatgpt.com/oauth/client.json")).toBeUndefined();
  const metadata = serverDocument("https://demo.cpsdesk.test");
  expect(metadata.scopes_supported).toEqual(["whoami"]);
  expect(metadata.code_challenge_methods_supported).toEqual(["S256"]);
  expect(metadata).not.toHaveProperty("registration_endpoint");
  expect(metadata).not.toHaveProperty("client_id_metadata_document_supported");
});
