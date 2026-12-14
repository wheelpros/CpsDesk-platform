import type { Configuration } from "oidc-provider" with { "resolution-mode": "import" };
import { registry } from "../clients";
import {
  clientAuth,
  grantTypes,
  lifetimeSeconds,
  pilotScope,
  providerRoutes,
  resumeCookie,
} from "../policy";

export function providerConfig(secret: string): Configuration {
  const cookie = { secure: true, httpOnly: true, signed: true, sameSite: "lax" as const };
  return {
    clients: registry.clients.map((client) => ({
      client_id: client.clientId,
      client_name: client.name,
      redirect_uris: [...client.redirectUris],
      token_endpoint_auth_method: clientAuth,
      grant_types: [...grantTypes],
      response_types: ["code"],
    })),
    responseTypes: ["code"],
    cookies: {
      keys: [secret],
      names: {
        session: "__Secure-cps_oidc",
        interaction: "__Secure-cps_choice",
        resume: resumeCookie,
      },
      short: { ...cookie },
      long: { ...cookie },
    },
    routes: providerRoutes,
    interactions: { url: (_, interaction) => "/api/oauth/connect/" + interaction.uid },
    ttl: lifetimeSeconds,
    issueRefreshToken: () => true,
    rotateRefreshToken: true,
    expiresWithSession: () => false,
    renderError: (ctx) => {
      ctx.type = "application/json";
      ctx.body = { error: "invalid_request" };
    },
  };
}

export async function providerFeatures(resource: string): Promise<Configuration["features"]> {
  const { errors } = await import("oidc-provider");
  return {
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
          scope: pilotScope,
          audience: resource,
          accessTokenFormat: "opaque",
          accessTokenTTL: lifetimeSeconds.AccessToken,
        };
      },
    },
  };
}
