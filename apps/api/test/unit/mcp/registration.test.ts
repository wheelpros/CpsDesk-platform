import { expect, it } from "vitest";
import {
  approvedRegistration,
  storedClient,
} from "../../../src/modules/oauth/registrations/registration";
import { registry } from "../../../src/modules/oauth/clients";
import { providerConfig } from "../../../src/modules/oauth/provider/provider-config";

const id = "test-id";
const payload = { ...providerConfig("fixture", registry.clients).clients![0]!, client_id: id };

it.each([
  { client_secret: "private" },
  { client_secret_expires_at: 0 },
  { jwks_uri: "https://example.test" },
  { sector_identifier_uri: "https://example.test" },
  { registration_access_token: "private" },
  { redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect/"] },
  { redirect_uris: [...payload.redirect_uris!, "https://example.test"] },
  { token_endpoint_auth_method: "client_secret_post" },
  { grant_types: ["client_credentials"] },
  { response_types: ["token"] },
  { scope: "whoami admin" },
  { client_name: "x".repeat(129) },
  { client_id: "wrong" },
  { agency_id: "other" },
])("rejects unsafe or unrecognized client data %#", (fields) => {
  expect(approvedRegistration(id, { ...payload, ...fields })).toBeUndefined();
});

it("does not allow a persisted registration to shadow static IDs or claim a document URL", () => {
  for (const client_id of [
    "cpsdesk-chatgpt",
    "cpsdesk-claude",
    "https://chatgpt.com/oauth/client.json",
    "a".repeat(129),
    "",
    "a b",
  ]) {
    expect(approvedRegistration(client_id, { ...payload, client_id })).toBeUndefined();
  }
});

it("fails closed on changed metadata, digest, profile, status or method", () => {
  const approved = approvedRegistration(id, payload)!;
  const row = {
    ...approved,
    id: "registration",
    agencyId: "agency",
    createdAt: new Date(),
    validatedAt: new Date(),
    lastUsedAt: null,
    revokedAt: null,
    status: "active" as const,
  };
  expect(storedClient(row)).toMatchObject({
    clientId: id,
    registrationId: row.id,
    applicationId: "cpsdesk-chatgpt",
  });
  for (const patch of [
    { metadata: { ...row.metadata, refresh: false } },
    { metadata: { ...row.metadata, unknown: true } },
    { digest: "f".repeat(64) },
    { applicationId: "cpsdesk-claude" },
    { label: "Claimed vendor" },
    { status: "suspended" as const },
    { revokedAt: new Date() },
    { method: "cimd" as const },
  ])
    expect(storedClient({ ...row, ...patch })).toBeUndefined();
});
