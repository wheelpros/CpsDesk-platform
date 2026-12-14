import { z } from "zod";
import type { oauthClients } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { registry } from "../clients";

const documents = new Map([
  ["https://chatgpt.com/oauth/client.json", "cpsdesk-chatgpt"],
  ["https://claude.ai/oauth/mcp-oauth-client-metadata", "cpsdesk-claude"],
]);

export function documentProfile(id: unknown) {
  if (typeof id !== "string") return;
  const applicationId = documents.get(id);
  return registry.clients.find((c) => c.applicationId === applicationId);
}

const auth = z.enum(["none", "private_key_jwt"]);
const strings = z.array(z.string().min(1).max(128)).min(1).max(16);
const https = z.url({ protocol: /^https$/ }).max(1024);
// Discard all display and key URLs. The provider receives only the public code flow.
const schema = z.strictObject({
  client_id: z.string(),
  client_name: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .regex(/^[^\p{Cc}\p{Cf}]+$/u),
  redirect_uris: z.tuple([z.string()]),
  grant_types: strings,
  response_types: strings,
  token_endpoint_auth_method: auth.optional(),
  token_endpoint_auth_methods_supported: z.array(auth).min(1).max(2).optional(),
  client_uri: https.optional(),
  logo_uri: https.optional(),
  jwks_uri: https.optional(),
  token_endpoint_auth_signing_alg: z.literal("RS256").optional(),
});

function registration(clientId: string, refresh: boolean) {
  const profile = documentProfile(clientId);
  if (!profile) return;
  const value = {
    clientId,
    applicationId: profile.applicationId,
    method: "cimd" as const,
    label: "OAuth client",
    metadata: { redirectUri: profile.redirectUris[0]!, refresh },
  };
  return { ...value, digest: hashToken(JSON.stringify(value)) };
}

export function approveDocument(id: string, input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success) return;
  const doc = result.data;
  const methods = doc.token_endpoint_auth_methods_supported ?? [
    doc.token_endpoint_auth_method ?? "none",
  ];
  if (
    doc.client_id !== id ||
    !methods.includes("none") ||
    (doc.token_endpoint_auth_method && !methods.includes(doc.token_endpoint_auth_method)) ||
    !doc.grant_types.includes("authorization_code") ||
    !doc.response_types.includes("code")
  )
    return;
  const approved = registration(id, doc.grant_types.includes("refresh_token"));
  if (approved?.metadata.redirectUri === doc.redirect_uris[0]) return approved;
}

export type ApprovedDocument = NonNullable<ReturnType<typeof approveDocument>>;

export function snapshot(row: typeof oauthClients.$inferSelect) {
  if (row.method !== "cimd" || row.status !== "active" || row.revokedAt) return;
  const parsed = z
    .strictObject({ refresh: z.boolean(), redirectUri: z.string() })
    .safeParse(row.metadata);
  if (!parsed.success) return;
  const approved = registration(row.clientId, parsed.data.refresh);
  if (
    !approved ||
    row.digest !== approved.digest ||
    row.applicationId !== approved.applicationId ||
    row.label !== approved.label ||
    parsed.data.redirectUri !== approved.metadata.redirectUri
  )
    return;
  return {
    clientId: row.clientId,
    registrationId: row.id,
    applicationId: row.applicationId,
    name: registry.applicationName(row.applicationId),
    redirectUris: [approved.metadata.redirectUri],
    refresh: parsed.data.refresh,
    digest: row.digest,
  };
}
