import { createHash } from "node:crypto";
import type { GoogleConfig } from "../../../config";

/** What we accept from Google about the person signing in. */
export interface GoogleIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
  nonce: string | undefined;
}

export interface AuthorizationRequest {
  state: string;
  codeVerifier: string;
  nonce: string;
}

/** The two calls to Google, behind an interface so tests can stand in for Google. */
export interface IdentityProvider {
  authorizationUrl(request: AuthorizationRequest): URL;
  exchange(code: string, codeVerifier: string): Promise<GoogleIdentity>;
}

export const IDENTITY_PROVIDER = Symbol("IDENTITY_PROVIDER");

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const EXCHANGE_TIMEOUT_MS = 10_000;

export const pkceChallenge = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");

/**
 * Google over OpenID Connect, authorization code flow with PKCE and a nonce.
 * The ID token comes straight from Google's token endpoint over TLS, which
 * OpenID Connect Core 3.1.3.7 accepts in place of checking its signature;
 * issuer, audience, expiry and nonce are still checked.
 */
export class GoogleOidcProvider implements IdentityProvider {
  constructor(private readonly config: GoogleConfig) {}

  authorizationUrl({ state, codeVerifier, nonce }: AuthorizationRequest): URL {
    const url = new URL(AUTHORIZE_URL);
    url.search = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: pkceChallenge(codeVerifier),
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();
    return url;
  }

  async exchange(code: string, codeVerifier: string): Promise<GoogleIdentity> {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        code_verifier: codeVerifier,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        redirect_uri: this.config.redirectUri,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(EXCHANGE_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Google token endpoint answered ${response.status}`);
    const { id_token: idToken } = (await response.json()) as { id_token?: string };
    if (!idToken) throw new Error("Google sent no ID token");
    return identityFromIdToken(idToken, this.config.clientId);
  }
}

/** Reads and checks the claims of an ID token received directly from Google. */
export function identityFromIdToken(
  idToken: string,
  clientId: string,
  now = Date.now(),
): GoogleIdentity {
  const payload = idToken.split(".")[1];
  if (!payload) throw new Error("Malformed ID token");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as Record<
    string,
    unknown
  >;

  if (!ISSUERS.has(String(claims.iss))) throw new Error("ID token from another issuer");
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience.includes(clientId)) throw new Error("ID token for another client");
  if (typeof claims.exp !== "number" || claims.exp * 1000 <= now)
    throw new Error("ID token expired");
  if (typeof claims.sub !== "string" || typeof claims.email !== "string") {
    throw new Error("ID token without subject or email");
  }
  return {
    subject: claims.sub,
    email: claims.email.toLowerCase(),
    emailVerified: claims.email_verified === true,
    nonce: typeof claims.nonce === "string" ? claims.nonce : undefined,
  };
}
