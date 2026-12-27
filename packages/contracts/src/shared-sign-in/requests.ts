import { z } from "zod";

/*
 * Between a portal and the shared Google sign-in service (apps/login). They run
 * on different servers and may be different releases, so change these with care.
 */

/** Names a portal in the service's list. It has no dot, which separates it in the state and nonce. */
export const signInPortalId = z.string().regex(/^[a-z0-9-]{1,40}$/);

/** A random value the portal made for one attempt. */
const attemptToken = z.string().regex(/^[\w-]{20,128}$/);

/** GET /authorize: the browser arrives from a portal on its way to Google. */
export const sharedSignInAuthorizeQuery = z.strictObject({
  portal: signInPortalId,
  state: z.string().regex(/^[\w.-]{20,256}$/),
  nonce: attemptToken,
  code_challenge: z.string().regex(/^[\w-]{43}$/),
});

/** POST /token: the portal's server trades Google's code for who signed in. */
export const sharedSignInTokenRequest = z.strictObject({
  portal: signInPortalId,
  code: z.string().min(1).max(2048),
  codeVerifier: z.string().regex(/^[\w.~-]{43,128}$/),
});
export type SharedSignInTokenRequest = z.infer<typeof sharedSignInTokenRequest>;
