import type {
  GoogleIdentity,
  IdentityProvider,
} from "../../../src/core/auth/google/google-identity";

/**
 * Stands in for Google. The "code" Google would return is just the identity
 * we want Google to vouch for, so each test picks who signs in.
 */
export const fakeGoogle: IdentityProvider = {
  authorizationUrl: ({ state, nonce, codeVerifier }) => {
    const url = new URL("https://google.test/auth");
    url.search = new URLSearchParams({ state, nonce, verifier: codeVerifier }).toString();
    return url;
  },
  exchange: async (code) => JSON.parse(Buffer.from(code, "base64url").toString()),
};

export const codeFor = (identity: Partial<GoogleIdentity>) =>
  Buffer.from(JSON.stringify(identity)).toString("base64url");
