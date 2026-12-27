import { pkceChallenge, type GoogleIdentity } from "@cpsdesk/google-identity";
import type { Google } from "../sign-in.js";

type Person = Omit<GoogleIdentity, "nonce">;

/**
 * Stands in for Google and keeps its three promises: a code works once, only
 * with the verifier behind its challenge, and carries the nonce it was asked for.
 */
export class FakeGoogle implements Google {
  private issued = 0;
  private readonly codes = new Map<string, { challenge: string; identity: GoogleIdentity }>();

  authorizationUrl({ state, nonce, codeChallenge }: Parameters<Google["authorizationUrl"]>[0]) {
    const url = new URL("https://google.example/auth");
    url.search = new URLSearchParams({ state, nonce, challenge: codeChallenge }).toString();
    return url;
  }

  /** This person agrees on Google's page. */
  approve(url: URL, person: Person): { state: string; code: string } {
    const code = `code-${++this.issued}`;
    const { state, nonce, challenge } = Object.fromEntries(url.searchParams);
    this.codes.set(code, { challenge: challenge!, identity: { ...person, nonce } });
    return { state: state!, code };
  }

  async exchange(code: string, codeVerifier: string) {
    const issued = this.codes.get(code);
    this.codes.delete(code);
    if (!issued || issued.challenge !== pkceChallenge(codeVerifier)) throw new Error("refused");
    return issued.identity;
  }
}
