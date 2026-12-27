import {
  sharedSignInIdentity,
  type SharedSignInTokenRequest,
  type sharedSignInAuthorizeQuery,
} from "@cpsdesk/contracts";
import { pkceChallenge } from "@cpsdesk/google-identity";
import type { z } from "zod";
import type { SharedGoogleConfig } from "../../../config";
import type { AuthorizationRequest, GoogleIdentity, IdentityProvider } from "./google-identity";

/** Longer than the service waits for Google, so its answer arrives first. */
const EXCHANGE_TIMEOUT_MS = 12_000;

/**
 * Google through the shared sign-in service (apps/login), so this server needs
 * no Google client of its own. The verifier never passes through the browser: the
 * service first sees it when we redeem the code.
 */
export class SharedGoogleProvider implements IdentityProvider {
  constructor(private readonly config: SharedGoogleConfig) {}

  authorizationUrl({ state, codeVerifier, nonce }: AuthorizationRequest): URL {
    const query: z.infer<typeof sharedSignInAuthorizeQuery> = {
      portal: this.config.portal,
      state,
      nonce,
      code_challenge: pkceChallenge(codeVerifier),
    };
    const url = new URL("/authorize", this.config.url);
    url.search = new URLSearchParams(query).toString();
    return url;
  }

  async exchange(code: string, codeVerifier: string): Promise<GoogleIdentity> {
    const body: SharedSignInTokenRequest = { portal: this.config.portal, code, codeVerifier };
    const response = await fetch(new URL("/token", this.config.url), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.key}`,
      },
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(EXCHANGE_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Shared sign-in service answered ${response.status}`);
    return sharedSignInIdentity.parse(await response.json());
  }
}
