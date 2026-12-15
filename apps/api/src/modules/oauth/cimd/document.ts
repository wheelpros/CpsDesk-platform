import { z } from "zod";
import type { oauthClients } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { registry } from "../clients";

export const documentProfile = registry.documentProfile;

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

function registration(profile: NonNullable<ReturnType<typeof documentProfile>>, refresh: boolean) {
  const value = {
    clientId: profile.documentId,
    applicationId: profile.applicationId,
    method: "cimd" as const,
    label: "OAuth client",
    metadata: { redirectUri: profile.redirectUri, refresh },
  };
  return { ...value, digest: hashToken(JSON.stringify(value)) };
}

export function approveDocument(id: string, input: unknown) {
  const profile = documentProfile(id);
  if (!profile) return;
  const result = schema.safeParse(input);
  if (!result.success) return;
  const doc = result.data;
  const methods = doc.token_endpoint_auth_methods_supported ?? [
    doc.token_endpoint_auth_method ?? "none",
  ];
  if (
    doc.client_id !== id ||
    doc.redirect_uris[0] !== profile.redirectUri ||
    !methods.includes("none") ||
    (doc.token_endpoint_auth_method && !methods.includes(doc.token_endpoint_auth_method)) ||
    !doc.grant_types.includes("authorization_code") ||
    !doc.response_types.includes("code")
  )
    return;
  return registration(profile, doc.grant_types.includes("refresh_token"));
}

export type ApprovedDocument = NonNullable<ReturnType<typeof approveDocument>>;

export function snapshot(row: typeof oauthClients.$inferSelect) {
  if (row.method !== "cimd" || row.status !== "active" || row.revokedAt) return;
  const parsed = z
    .strictObject({ refresh: z.boolean(), redirectUri: z.string() })
    .safeParse(row.metadata);
  if (!parsed.success) return;
  const profile = documentProfile(row.clientId);
  if (!profile) return;
  const approved = registration(profile, parsed.data.refresh);
  if (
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
    name: profile.name,
    profileVersion: profile.profileVersion,
    redirectUris: [approved.metadata.redirectUri],
    refresh: parsed.data.refresh,
    digest: row.digest,
  };
}
