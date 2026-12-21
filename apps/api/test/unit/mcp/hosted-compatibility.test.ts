import { expect, it } from "vitest";
import { approveDocument } from "../../../src/modules/oauth/cimd/document";
import { registry } from "../../../src/modules/oauth/clients";
import { providerFeatures } from "../../../src/modules/oauth/provider/provider-config";
import { serverDocument } from "../../../src/modules/oauth/discovery/discovery";
import { hostedDocuments } from "../../api/support/mcp/oauth/hosted-documents";

it.each([
  {
    name: "ChatGPT",
    applicationId: "cpsdesk-chatgpt",
    digest: "2a342a01d8cc6fdd6a2f3cc16c939964738bb6616cd33a4a3620ae12e5a38199",
    codeOnly: "c5c9bbf03ddf964e266cab08b1743431337f623ad39ade5d48481282c2f1db06",
  },
  {
    name: "Claude",
    applicationId: "cpsdesk-claude",
    digest: "9c25cfe58a9c765604a8ab2c9ac13bde83e632892d1de75ef898939fa4a56e9a",
    codeOnly: "9bbe29749ebf20885a1a80c4e5b265420bc9384cfdfe1fddf21f79944c08a9d1",
  },
] as const)(
  "preserves the Phase 3 $name identity and approved digests",
  ({ name, applicationId, digest, codeOnly }) => {
    const doc = hostedDocuments[name];
    expect(registry.resolveClient(doc.client_id)).toBeUndefined();
    expect(approveDocument(applicationId, doc)).toBeUndefined();
    expect(approveDocument(doc.client_id, doc)).toEqual({
      applicationId,
      clientId: doc.client_id,
      method: "cimd",
      label: "OAuth client",
      metadata: { redirectUri: doc.redirect_uris[0], refresh: true },
      digest,
    });
    expect(
      approveDocument(doc.client_id, { ...doc, grant_types: ["authorization_code"] })?.digest,
    ).toBe(codeOnly);
  },
);

it.each([true, false])("advertises only the pilot capability with CIMD set to %s", (enabled) => {
  const issuer = "https://demo.cpsdesk.test";
  const metadata = serverDocument(issuer, "whoami", enabled);
  expect(metadata).toMatchObject({
    issuer,
    grant_types_supported: ["authorization_code", "refresh_token"],
    response_types_supported: ["code"],
    token_endpoint_auth_methods_supported: ["none"],
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
    scopes_supported: ["whoami"],
  });
  expect(metadata.client_id_metadata_document_supported).toBe(enabled ? true : undefined);
  expect(metadata).not.toHaveProperty("registration_endpoint");
});

it.each(["ChatGPT", "Claude"] as const)(
  "keeps %s branding changes separate from identity",
  (name) => {
    const doc = hostedDocuments[name];
    const current = approveDocument(doc.client_id, doc);
    expect(current).toBeDefined();
    expect(
      approveDocument(doc.client_id, {
        ...doc,
        client_name: "Replacement label",
        logo_uri: "https://example.test/updated.png",
        client_uri: "https://example.test",
        grant_types: ["refresh_token", "authorization_code"],
      }),
    ).toEqual(current);
    const other = hostedDocuments[name === "ChatGPT" ? "Claude" : "ChatGPT"];
    for (const change of [
      { client_id: other.client_id },
      { redirect_uris: other.redirect_uris },
      { redirect_uris: ["http://127.0.0.1:12345/callback"] },
      { redirect_uris: [doc.redirect_uris[0] + "?tenant=other"] },
      {
        token_endpoint_auth_method: "private_key_jwt",
        token_endpoint_auth_methods_supported: ["private_key_jwt"],
      },
      { token_endpoint_auth_method: "client_secret_basic" },
      { registration_access_token: "unexpected" },
      { scope: "whoami other" },
    ])
      expect(approveDocument(doc.client_id, { ...doc, ...change })).toBeUndefined();
  },
);

it("keeps enrollment confined to the immutable reviewed catalog", () => {
  expect(Object.isFrozen(registry.profiles)).toBe(true);
  expect(registry.profiles.map((profile) => profile.documentId).sort()).toEqual(
    [
      ...Object.values(hostedDocuments).map((doc) => doc.client_id),
      "https://mcp.cpsdesk.com/oauth/claude.json",
      "https://mcp.cpsdesk.com/oauth/chatgpt.json",
    ].sort(),
  );
  for (const id of ["cpsdesk-gemini", "cpsdesk-grok", "cpsdesk-muse"]) {
    expect(registry.hasApplication(id)).toBe(false);
    expect(registry.resolveClient(id)).toBeUndefined();
  }
});

it("explicitly disables registration and registration management at the provider", async () => {
  const features = await providerFeatures(
    { resource: "https://demo.cpsdesk.test/api/mcp", scope: "whoami" },
    async () => {},
  );
  expect(features?.registration?.enabled).toBe(false);
  expect(features?.registrationManagement?.enabled).toBe(false);
});
