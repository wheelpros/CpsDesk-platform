import { identityFromIdToken, type GoogleIdentity } from "./id-token";

/** The OAuth client registered in Google Cloud. */
export interface GoogleClientConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleAuthorization {
  state: string;
  nonce: string;
  codeChallenge: string;
}

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const EXCHANGE_TIMEOUT_MS = 10_000;

/**
 * Google over OpenID Connect, authorization code flow with PKCE and a nonce.
 * The ID token comes straight from Google's token endpoint over TLS, which
 * OpenID Connect Core 3.1.3.7 accepts in place of checking its signature;
 * issuer, audience, expiry and nonce are still checked.
 */
export class GoogleClient {
  constructor(private readonly config: GoogleClientConfig) {}

  authorizationUrl({ state, nonce, codeChallenge }: GoogleAuthorization): URL {
    const url = new URL(AUTHORIZE_URL);
    url.search = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: codeChallenge,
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
