import { promisify } from "node:util";
import { generateKeyPair } from "node:crypto";
import type { Db } from "@cpsdesk/db";
import type { Redis } from "ioredis";
import { clients } from "./clients";
import { activeStaff } from "./staff.repository";
import { sharedStorage } from "./redis-adapter";

export async function createIssuer(
  db: Db,
  redis: Redis,
  settings: { agencyId: string; issuer: string; secret: string },
) {
  const { default: Provider, errors } = await import("oidc-provider");
  const { issuer, agencyId, secret } = settings;
  const resource = issuer + "/api/mcp";
  // Only opaque OAuth credentials are exposed. No ID tokens or JWT verification across instances.
  const { privateKey } = await promisify(generateKeyPair)("rsa", { modulusLength: 2048 });
  const provider = new Provider(issuer, {
    adapter: await sharedStorage(redis, agencyId, db),
    jwks: { keys: [{ ...privateKey.export({ format: "jwk" }), kty: "RSA", use: "sig" }] },
    clients: clients.map((client) => ({
      ...client,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    })),
    responseTypes: ["code"],
    cookies: {
      keys: [secret],
      names: {
        session: "__Secure-cps_oidc",
        interaction: "__Secure-cps_choice",
        resume: "__Secure-cps_resume",
      },
      short: { secure: true, httpOnly: true, signed: true, sameSite: "lax" },
      long: { secure: true, httpOnly: true, signed: true, sameSite: "lax" },
    },
    routes: {
      authorization: "/api/oauth/authorize",
      token: "/api/oauth/token",
      revocation: "/api/oauth/revoke",
    },
    interactions: { url: (_, interaction) => "/api/oauth/connect/" + interaction.uid },
    features: {
      devInteractions: { enabled: false },
      revocation: {
        enabled: true,
        allowedPolicy: (_, client, token) => client.clientId === token.clientId,
      },
      pushedAuthorizationRequests: { enabled: false },
      userinfo: { enabled: false },
      rpInitiatedLogout: { enabled: false },
      dPoP: { enabled: false },
      resourceIndicators: {
        enabled: true,
        useGrantedResource: () => true,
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
    ttl: { AuthorizationCode: 90, AccessToken: 900, RefreshToken: 2592000, Interaction: 600 },
    issueRefreshToken: () => true,
    rotateRefreshToken: true,
    expiresWithSession: () => false,
    findAccount: async (_, accountId) =>
      (await activeStaff(db, agencyId, accountId))
        ? { accountId, claims: () => ({ sub: accountId }) }
        : undefined,
    renderError: (ctx) => {
      ctx.type = "application/json";
      ctx.body = { error: "invalid_request" };
    },
  });
  provider.proxy = true;
  return provider;
}
