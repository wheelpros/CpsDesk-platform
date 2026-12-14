import { expect, it } from "vitest";
import { approveDocument, documentProfile } from "../../../src/modules/oauth/cimd/document";
import { publicAddress } from "../../../src/modules/oauth/cimd/destination";
import { freshness } from "../../../src/modules/oauth/cimd/freshness";

const id = "https://chatgpt.com/oauth/client.json";
const document = {
  client_id: id,
  client_name: "Untrusted",
  redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
  response_types: ["code"],
  grant_types: [
    "authorization_code",
    "refresh_token",
    "urn:ietf:params:oauth:grant-type:jwt-bearer",
  ],
  token_endpoint_auth_method: "private_key_jwt",
  token_endpoint_auth_methods_supported: ["none", "private_key_jwt"],
  jwks_uri: "https://chatgpt.com/oauth/jwks.json",
};
it("keeps the approved public intersection and server identity", () => {
  expect(approveDocument(id, document)).toMatchObject({
    applicationId: "cpsdesk-chatgpt",
    method: "cimd",
    metadata: { refresh: true },
  });
  expect(JSON.stringify(approveDocument(id, document))).not.toContain("Untrusted");
});
it.each([
  id + "?",
  id + "#x",
  id.replace("chatgpt", "ChatGPT"),
  id.replace("https", "http"),
  id.replace("oauth", "../oauth"),
])("rejects non-exact %s", (url) => expect(documentProfile(url)).toBeUndefined());
it.each([
  { client_id: id + "/" },
  { redirect_uris: [...document.redirect_uris, "https://other.test"] },
  { client_secret: "no" },
  { sector_identifier_uri: id },
  { token_endpoint_auth_methods_supported: ["private_key_jwt"] },
  { grant_types: ["refresh_token"] },
  { client_name: "" },
  { response_types: ["token"] },
])("denies unsafe documents %j", (change) => {
  expect(approveDocument(id, { ...document, ...change })).toBeUndefined();
});
it.each([
  "::",
  "::1",
  "::ffff:127.0.0.1",
  "fe80::1",
  "fc00::1",
  "2001:db8::1",
  "2002::1",
  "64:ff9b::1",
  "127.0.0.1",
  "0.0.0.0",
  "10.1.0.1",
  "100.64.1.2",
  "169.254.169.254",
  "192.168.0.1",
  "224.0.0.1",
  "203.0.113.4",
  "198.18.0.1",
])("blocks %s", (ip) => expect(publicAddress(ip)).toBe(false));
it("admits public addresses only", () => {
  expect(publicAddress("1.1.1.1")).toBe(true);
  expect(publicAddress("2606:4700:4700::1111")).toBe(true);
});
it("bounds freshness and respects origin restrictions", () => {
  expect(freshness({ "cache-control": "public, max-age=7200" })).toBe(3600);
  expect(freshness({ "cache-control": "max-age=300", age: "55" })).toBe(245);
  for (const directive of ["private", "no-store", "no-cache", "max-age=0", "max-age=1, max-age=2"])
    expect(freshness({ "cache-control": directive })).toBe(0);
});
