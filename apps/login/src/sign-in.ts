import type {
  SharedSignInIdentity,
  SharedSignInTokenRequest,
  sharedSignInAuthorizeQuery,
} from "@cpsdesk/contracts";
import type { GoogleClient } from "@cpsdesk/google-identity";
import type { z } from "zod";
import { bindToPortal, readBoundValue } from "./bound-value.js";
import type { Portal, Portals } from "./portals/portals.js";

export type Google = Pick<GoogleClient, "authorizationUrl" | "exchange">;

/**
 * One Google sign-in shared by every portal, whatever its domain.
 *
 *   authorize  a portal sends the browser here, and it goes on to Google
 *   callback   Google sends it back here, and it returns to its own portal with Google's code
 *   exchange   that portal's server trades the code, with its key, for who signed in
 *
 * Nothing is stored. Google accepts a code once, and only with the verifier the
 * portal never sent through the browser. The portal still decides who gets in.
 */
export class SharedSignIn {
  constructor(
    private readonly google: Google,
    private readonly portals: Portals,
  ) {}

  authorize(query: z.infer<typeof sharedSignInAuthorizeQuery>): URL | null {
    const portal = this.portals.find(query.portal);
    if (!portal) return null;
    return this.google.authorizationUrl({
      state: bindToPortal(portal.id, query.state),
      nonce: bindToPortal(portal.id, query.nonce),
      codeChallenge: query.code_challenge,
    });
  }

  /** Without a code, the person cancelled: the portal shows its own message. */
  callback(state: string, code: string | undefined): { portal: Portal; location: URL } | null {
    const bound = readBoundValue(state);
    const portal = bound && this.portals.find(bound.portalId);
    if (!portal) return null;
    const location = new URL("/api/auth/google/callback", portal.origin);
    location.searchParams.set("state", bound.value);
    if (code) location.searchParams.set("code", code);
    return { portal, location };
  }

  /** Null when the sign-in was started for another portal. */
  async exchange(
    portal: Portal,
    request: SharedSignInTokenRequest,
  ): Promise<SharedSignInIdentity | null> {
    const identity = await this.google.exchange(request.code, request.codeVerifier);
    const bound = readBoundValue(identity.nonce ?? "");
    if (bound?.portalId !== portal.id) return null;
    return { ...identity, nonce: bound.value };
  }
}
