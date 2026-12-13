import type { Redis } from "ioredis";
import { sharedStorage } from "./redis-adapter";
import type { Db } from "@cpsdesk/db";
import { activeStaff } from "./staff.repository";
import { newToken } from "../../../../../src/core/auth/tokens";

export const issuer = "https://acme.cpsdesk.test";
export const resource = issuer + "/api/mcp";
export const clientId = "compatibility";
export const redirect = "https://client.example.test/callback";

const cookieKey = newToken();
export async function testIssuer(db: Db, agencyId: string, redis: Redis) {
  const { default: Provider, errors } = await import("oidc-provider");
  return new Provider(issuer, {
    adapter: await sharedStorage(redis, agencyId),
    clients: [
      {
        client_id: clientId,
        redirect_uris: [redirect],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      },
    ],
    cookies: { keys: [cookieKey] },
    features: {
      devInteractions: { enabled: false },
      revocation: { enabled: true },
      resourceIndicators: {
        enabled: true,
        getResourceServerInfo: (_, url) => {
          if (url !== resource) throw new errors.InvalidTarget();
          return {
            scope: "whoami",
            audience: resource,
            accessTokenFormat: "opaque",
            accessTokenTTL: 900,
          };
        },
      },
    },
    ttl: { AuthorizationCode: 90, AccessToken: 900, RefreshToken: 2592000 },
    issueRefreshToken: () => true,
    rotateRefreshToken: true,
    findAccount: async (_, accountId) =>
      (await activeStaff(db, agencyId, accountId))
        ? { accountId, claims: () => ({ sub: accountId }) }
        : undefined,
  });
}
