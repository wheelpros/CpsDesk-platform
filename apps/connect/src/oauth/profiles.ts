import { ACCESS_SCOPES, IDENTITY_SCOPE } from "@cpsdesk/contracts";
import { z } from "zod";
import { appName, type App } from "../connections/connection.repository.js";
import { readJson, type Remote } from "../portal/transport.js";

export const origin = "https://mcp.cpsdesk.com";
export const resource = origin + "/mcp";
/**
 * Every area any portal can release. Each portal advertises its own, and the
 * request is cut down to those before the person gets there.
 */
export const scopes: readonly string[] = [IDENTITY_SCOPE, ...ACCESS_SCOPES];
export const clients = {
  claude: {
    name: "Claude",
    id: "https://claude.ai/oauth/mcp-oauth-client-metadata",
    redirect: "https://claude.ai/api/mcp/auth_callback",
  },
  chatgpt: {
    name: "ChatGPT",
    id: "https://chatgpt.com/oauth/client.json",
    redirect: "https://chatgpt.com/connector_platform_oauth_redirect",
  },
} as const;
export function identify(id: string) {
  return appName.options.find((key) => clients[key].id === id);
}
export function documentFor(app: App) {
  return {
    client_id: origin + "/oauth/" + app + ".json",
    client_name: clients[app].name + " via CpsDesk",
    redirect_uris: [origin + "/oauth/callback/" + app],
    response_types: ["code"],
    grant_types: ["authorization_code", "refresh_token"],
    token_endpoint_auth_method: "none",
  };
}
export const authorizationServer = {
  issuer: origin,
  authorization_endpoint: origin + "/oauth/authorize",
  token_endpoint: origin + "/oauth/token",
  revocation_endpoint: origin + "/oauth/revoke",
  token_endpoint_auth_methods_supported: ["none"],
  revocation_endpoint_auth_methods_supported: ["none"],
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  authorization_response_iss_parameter_supported: true,
  client_id_metadata_document_supported: true,
  scopes_supported: scopes,
};

const metadata = z.object({
  client_id: z.string(),
  redirect_uris: z.tuple([z.string()]),
  client_name: z.string().min(1),
  grant_types: z.array(z.string()),
  response_types: z.array(z.string()),
  token_endpoint_auth_method: z.string().optional(),
  token_endpoint_auth_methods_supported: z.array(z.string()).optional(),
});

export async function verifyClient(remote: Remote, app: App, signal: AbortSignal) {
  const client = clients[app];
  const response = await remote(new URL(client.id), signal);
  const doc = metadata.parse(await readJson(response));
  const methods = doc.token_endpoint_auth_methods_supported ?? [
    doc.token_endpoint_auth_method ?? "none",
  ];
  return (
    response.status === 200 &&
    doc.client_id === client.id &&
    doc.redirect_uris[0] === client.redirect &&
    doc.response_types.includes("code") &&
    doc.grant_types.includes("authorization_code") &&
    doc.grant_types.includes("refresh_token") &&
    methods.includes("none") &&
    (!doc.token_endpoint_auth_method || methods.includes(doc.token_endpoint_auth_method))
  );
}
