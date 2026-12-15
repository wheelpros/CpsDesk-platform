import { z } from "zod";
import type { oauthClients } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { registry } from "../clients";
import { clientAuth, pilotScope } from "../policy";

type Row = typeof oauthClients.$inferSelect;
export type ClientIdentity = {
  clientId: string;
  applicationId: string;
  registrationId: string | null;
  digest: string;
  profileVersion: number;
};

const publicId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const metadata = z.strictObject({ redirectUri: z.string().max(256), refresh: z.boolean() });
const label = "OAuth client";

// Accept only the public code flow and the pinned provider's harmless default properties.
// Never persist a provider payload or use its claimed name for policy or display.
const providerClient = z.strictObject({
  client_id: publicId,
  redirect_uris: z.tuple([metadata.shape.redirectUri]),
  token_endpoint_auth_method: z.literal(clientAuth),
  grant_types: z.union([
    z.tuple([z.literal("authorization_code")]),
    z.tuple([z.literal("authorization_code"), z.literal("refresh_token")]),
  ]),
  response_types: z.tuple([z.literal("code")]),
  scope: z.literal(pilotScope).optional(),
  client_name: z.string().max(128).optional(),
  client_id_issued_at: z.number().int().nonnegative().optional(),
  application_type: z.literal("web").optional(),
  subject_type: z.literal("public").optional(),
  id_token_signed_response_alg: z.literal("RS256").optional(),
  require_auth_time: z.literal(false).optional(),
  post_logout_redirect_uris: z.tuple([]).optional(),
  require_pushed_authorization_requests: z.literal(false).optional(),
  dpop_bound_access_tokens: z.literal(false).optional(),
});

export function isStoredClientId(id: unknown): id is string {
  return (
    publicId.safeParse(id).success && !registry.resolveClient(id) && !registry.hasApplication(id)
  );
}

function registration(clientId: string, approved: z.infer<typeof metadata>) {
  if (!isStoredClientId(clientId)) return;
  const matches = registry.clients.filter((c) => c.redirectUris.includes(approved.redirectUri));
  const [profile] = matches;
  if (!profile || matches.length !== 1) return;
  const value = {
    clientId,
    applicationId: profile.applicationId,
    method: "dcr" as const,
    label,
    metadata: approved,
  };
  return { ...value, digest: hashToken(JSON.stringify(value)) };
}

export function approvedRegistration(id: string, payload: unknown) {
  const parsed = providerClient.safeParse(payload);
  if (!parsed.success || parsed.data.client_id !== id) return;
  return registration(id, {
    redirectUri: parsed.data.redirect_uris[0],
    refresh: parsed.data.grant_types.length === 2,
  });
}

export function storedClient(row: Row) {
  if (row.status !== "active" || row.revokedAt || row.method !== "dcr") return;
  const parsed = metadata.safeParse(row.metadata);
  if (!parsed.success) return;
  const expected = registration(row.clientId, parsed.data);
  const profile = registry.profile(row.applicationId);
  if (
    !profile ||
    !expected ||
    expected.applicationId !== row.applicationId ||
    expected.digest !== row.digest ||
    row.label !== label
  )
    return;
  return {
    registrationId: row.id,
    digest: expected.digest,
    profileVersion: profile.profileVersion,
    applicationId: expected.applicationId,
    clientId: row.clientId,
    redirectUris: [parsed.data.redirectUri],
    name: label,
    refresh: parsed.data.refresh,
  };
}
