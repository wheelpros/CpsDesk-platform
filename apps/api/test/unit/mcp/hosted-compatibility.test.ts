import { expect, it } from "vitest";
import { approveDocument } from "../../../src/modules/oauth/cimd/document";
import { registry } from "../../../src/modules/oauth/clients";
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
  const metadata = serverDocument(issuer, enabled);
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
