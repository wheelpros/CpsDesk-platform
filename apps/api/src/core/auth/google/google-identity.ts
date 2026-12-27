import {
  GoogleClient,
  pkceChallenge,
  type GoogleClientConfig,
  type GoogleIdentity,
} from "@cpsdesk/google-identity";

export type { GoogleIdentity };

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

/** Google directly, with an OAuth client of this server's own. */
export class DirectGoogleProvider implements IdentityProvider {
  private readonly google: GoogleClient;

  constructor(config: GoogleClientConfig) {
    this.google = new GoogleClient(config);
  }

  authorizationUrl({ state, codeVerifier, nonce }: AuthorizationRequest): URL {
    return this.google.authorizationUrl({
      state,
      nonce,
      codeChallenge: pkceChallenge(codeVerifier),
    });
  }

  exchange(code: string, codeVerifier: string): Promise<GoogleIdentity> {
    return this.google.exchange(code, codeVerifier);
  }
}
