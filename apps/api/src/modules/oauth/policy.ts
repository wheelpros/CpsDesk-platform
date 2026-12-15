export const pilotScope = "whoami";
export const lifetimeSeconds = {
  // Preserve the pinned provider's original defaults across version upgrades.
  Grant: 14 * 24 * 60 * 60,
  Session: 14 * 24 * 60 * 60,
  AuthorizationCode: 90,
  AccessToken: 15 * 60,
  RefreshToken: 30 * 24 * 60 * 60,
  Interaction: 10 * 60,
};
export const providerRoutes = {
  authorization: "/api/oauth/authorize",
  token: "/api/oauth/token",
  revocation: "/api/oauth/revoke",
};
export const grantTypes = ["authorization_code", "refresh_token"];
export const clientAuth = "none";
export const resumeCookie = "__Secure-cps_resume";
