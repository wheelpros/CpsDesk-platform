import { expect, it } from "vitest";
import { createRegistry, registry } from "../../../src/modules/oauth/clients";
import { hostedProfiles } from "../../../src/modules/oauth/profiles/hosted";
import { serverDocument } from "../../../src/modules/oauth/discovery/discovery";
import { providerConfig } from "../../../src/modules/oauth/provider/provider-config";

const [profile, other] = hostedProfiles;
const second = { applicationId: other.id, clientId: other.id };
const registration = {
  clientId: "oauth-only",
  applicationId: profile.id,
};

it("keeps policy keys separate from exact protocol identifiers", () => {
  const catalog = createRegistry(hostedProfiles, [registration, second]);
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
  expect(() => createRegistry([profile, profile], [registration])).toThrow(
    "Duplicate application ID",
  );
  expect(() => createRegistry([profile], [])).toThrow("Missing static registration");
  expect(() => createRegistry([other], [registration])).toThrow("Unknown application ID");
  expect(() =>
    createRegistry([profile], [registration, { ...registration, clientId: "alias" }]),
  ).toThrow("Multiple clients for one application");
  expect(() =>
    createRegistry([profile, other], [registration, { ...registration, applicationId: other.id }]),
  ).toThrow("Duplicate OAuth client ID");
});

it("keeps document-only applications out of the legacy null-grant bindings", () => {
  const extra = {
    ...profile,
    id: "fixture",
    name: "Fixture",
    callbackPath: "/fixture",
    documentPath: "/fixture.json",
  };
  const profiles = [...hostedProfiles, extra];
  const catalog = createRegistry(profiles, [registration, second]);
  const document = catalog.documentProfile(extra.origin + extra.documentPath);
  expect(document?.applicationId).toBe(extra.id);
  expect(Object.isFrozen(document)).toBe(true);
  expect(catalog.resolveClient(extra.id)).toBeUndefined();
  expect(catalog.clients).toHaveLength(2);
  expect(() =>
    createRegistry(profiles, [
      registration,
      second,
      { clientId: extra.id, applicationId: extra.id },
    ]),
  ).toThrow("Invalid static binding");
  expect(() =>
    createRegistry(hostedProfiles, [{ ...registration, clientId: other.id }, second]),
  ).toThrow("Invalid static binding");
});

it.each([
  { documentPath: "/alternate.json" },
  { callbackPath: "/alternate_callback" },
  { name: "Claimed app" },
  { documentPath: "/oauth/client.json?x" },
  { documentPath: "//example.test/client.json" },
  { documentPath: "/oauth/../client.json" },
  { documentPath: "/oauth/%2e/client.json" },
  { callbackPath: "/callback#x" },
  { callbackPath: "/callback/*" },
  { callbackPath: profile.documentPath },
  { origin: "https://claude.ai" },
  { origin: "http://chatgpt.com" },
  { origin: "https://chatgpt.com:443" },
  { origin: "https://user@chatgpt.com" },
  { origin: "https://chatgpt.com.example.test" },
  { auth: "private_key_jwt" },
  { profileVersion: 2 },
  { name: "Untrusted\u202e" },
])("rejects an unsafe profile at startup %j", (change) => {
  const invalid = { ...profile, ...change };
  expect(() => createRegistry([invalid, other], [registration, second])).toThrow();
});

it("rejects shared document IDs and callbacks across applications", () => {
  const duplicate = { ...profile, id: "fixture" };
  expect(() => createRegistry([...hostedProfiles, duplicate], [registration, second])).toThrow(
    "Duplicate document ID",
  );
  expect(() =>
    createRegistry(
      [...hostedProfiles, { ...duplicate, documentPath: "/other" }],
      [registration, second],
    ),
  ).toThrow("Ambiguous callback");
});

it("keeps the two existing public clients and their exact callbacks", () => {
  const configured = providerConfig("test", registry.clients).clients;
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
  const metadata = serverDocument("https://demo.cpsdesk.test", "whoami");
  expect(metadata.scopes_supported).toEqual(["whoami"]);
  expect(metadata.code_challenge_methods_supported).toEqual(["S256"]);
  expect(metadata).not.toHaveProperty("registration_endpoint");
  expect(metadata).not.toHaveProperty("client_id_metadata_document_supported");
});
