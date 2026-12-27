import { Inject, Injectable, Logger } from "@nestjs/common";
import { agencyBySubdomain, type Actor, type AgencyRow, type Db } from "@cpsdesk/db";
import { DB } from "../../database/database.module";
import type { Browser } from "../sessions/browser-sessions";
import { SessionsRepository } from "../sessions/sessions.repository";
import { SignInGate } from "../two-step/sign-in-gate";
import { hashToken, newToken } from "../tokens";
import { GoogleLoginsRepository } from "./google-logins.repository";
import { IDENTITY_PROVIDER, type IdentityProvider } from "./google-identity";

const ATTEMPT_TTL_MS = 10 * 60 * 1000;

/** Where the browser goes next. Failures always land on the agency's sign-in page. */
export type GoogleStep =
  { ok: true; location: string } | { ok: false; location: string | null; reason: string };

/**
 * Sign in with Google for people who already have an account in the agency.
 *
 *   start     on the agency's host: remember the attempt, send the browser to Google
 *   callback  on the one host Google or the shared service returns to: check the answer,
 *             find the person, hand back a one-time code to the agency's host
 *   finish    on the agency's host: same browser, code unused, then a session or the two-step page
 *
 * The agency rides along in the OAuth state ("acme.<random>"), so the shared
 * callback knows which agency's rows to look in.
 */
@Injectable()
export class GoogleSignInService {
  private readonly logger = new Logger(GoogleSignInService.name);

  constructor(
    @Inject(IDENTITY_PROVIDER) private readonly google: IdentityProvider,
    @Inject(DB) private readonly db: Db,
    private readonly logins: GoogleLoginsRepository,
    private readonly accounts: SessionsRepository,
    private readonly gate: SignInGate,
  ) {}

  async start(agency: AgencyRow, returnOrigin: string, redirectPath: string) {
    const state = `${agency.subdomain}.${newToken()}`;
    const browserToken = newToken();
    const codeVerifier = newToken();
    const nonce = newToken();
    await this.logins.create(agency.id, {
      stateHash: hashToken(state),
      browserHash: hashToken(browserToken),
      codeVerifier,
      nonce,
      returnOrigin,
      redirectPath,
      expiresAt: new Date(Date.now() + ATTEMPT_TTL_MS),
    });
    return { url: this.google.authorizationUrl({ state, codeVerifier, nonce }), browserToken };
  }

  async callback(state: string, code: string | undefined): Promise<GoogleStep> {
    const subdomain = state.split(".")[0] ?? "";
    const agency = await agencyBySubdomain(this.db, subdomain);
    const login = agency ? await this.logins.findPendingByState(agency.id, hashToken(state)) : null;
    if (!agency || !login) return { ok: false, location: null, reason: "unknown_state" };

    const failed = (reason: string): GoogleStep => ({
      ok: false,
      location: `${login.returnOrigin}/sign-in?error=google`,
      reason,
    });
    if (!code) return failed("cancelled");

    const identity = await this.google.exchange(code, login.codeVerifier).catch((error: Error) => {
      this.logger.warn(`Google code exchange failed: ${error.message}`);
      return null;
    });
    if (!identity) return failed("exchange_failed");
    if (identity.nonce !== login.nonce) return failed("nonce_mismatch");
    if (!identity.emailVerified) return failed("email_unverified");

    const user = await this.accounts.findUserByEmail(agency.id, identity.email);
    if (!user || user.status !== "active") return failed("no_account");
    // Once linked, only that Google account signs in, even if the address is later reused.
    if (user.googleSubject && user.googleSubject !== identity.subject)
      return failed("other_account");

    const handoff = newToken();
    await this.logins.approve(agency.id, login.id, {
      userId: user.id,
      googleSubject: identity.subject,
      handoffHash: hashToken(handoff),
    });
    const finish = new URL(`${login.returnOrigin}/api/auth/google/finish`);
    finish.searchParams.set("code", handoff);
    return { ok: true, location: finish.toString() };
  }

  async finish(
    agency: AgencyRow,
    handoff: string,
    browserToken: string | undefined,
    browser: Browser,
    actor: Actor,
  ) {
    const login = await this.logins.consume(agency.id, hashToken(handoff));
    if (!login?.userId || !browserToken || login.browserHash !== hashToken(browserToken))
      return null;
    const user = await this.accounts.findActiveUser(agency.id, login.userId);
    if (!user) return null;
    const admission = await this.gate.admit(agency, user, browser, actor);
    return { admission, redirectPath: login.redirectPath };
  }
}
