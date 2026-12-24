import type { ClientMetadata, Configuration } from "oidc-provider" with {
  "resolution-mode": "import",
};
import { clientAuth, grantTypes, lifetimeSeconds, providerRoutes, resumeCookie } from "../policy";

interface ProviderClient {
  clientId: string;
  name: string;
  redirectUris: readonly string[];
  refresh: boolean;
}

// whoami and the areas are resource scopes. The provider rejects them as issuer scopes.
export function providerMetadata(client: ProviderClient): ClientMetadata {
  return {
    client_id: client.clientId,
    client_name: client.name,
    redirect_uris: [...client.redirectUris],
    token_endpoint_auth_method: clientAuth,
    grant_types: client.refresh ? [...grantTypes] : ["authorization_code"],
    response_types: ["code"],
  };
}

export function providerConfig(secret: string, clients: readonly ProviderClient[]): Configuration {
  const cookie = { secure: true, httpOnly: true, signed: true, sameSite: "lax" as const };
  return {
    clients: clients.map(providerMetadata),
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
    issueRefreshToken: (_, client) => client.grantTypeAllowed("refresh_token"),
    rotateRefreshToken: true,
    expiresWithSession: () => false,
    renderError: (ctx) => {
      ctx.type = "application/json";
      ctx.body = { error: "invalid_request" };
    },
  };
}

export async function providerFeatures(
  { resource, scope }: { resource: string; scope: string },
  revokeFamily: (grantId: string) => Promise<void>,
): Promise<Configuration["features"]> {
  const { errors } = await import("oidc-provider");
  return {
    devInteractions: { enabled: false },
    // The internal client adapter must never become a public registration service.
    registration: { enabled: false },
    registrationManagement: { enabled: false },
    revocation: {
      enabled: true,
      // The provider destroys the presented token before invoking its family callbacks.
      // Complete the audited transition first so a failed attempt remains retryable.
      allowedPolicy: async (_, client, token) => {
        if (client.clientId !== token.clientId || !("grantId" in token) || !token.grantId)
          return false;
        await revokeFamily(token.grantId);
        return true;
      },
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
          scope,
          audience: resource,
          accessTokenFormat: "opaque",
          accessTokenTTL: lifetimeSeconds.AccessToken,
        };
      },
    },
  };
}
