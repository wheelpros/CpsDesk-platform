import { Inject, Injectable, Logger } from "@nestjs/common";
import { agencyBySubdomain, type Actor, type AgencyRow, type Db } from "@cpsdesk/db";
import { DB } from "../../database/database.module";
import type { Browser } from "../sessions/browser-sessions";
import { SessionsRepository } from "../sessions/sessions.repository";
import { SignInGate, type Admission } from "../two-step/sign-in-gate";
import { hashToken, newToken } from "../tokens";
import { GoogleLoginsRepository, type GoogleLoginRow } from "./google-logins.repository";
import { GoogleNewcomersRepository } from "./google-newcomers.repository";
import { IDENTITY_PROVIDER, type GoogleIdentity, type IdentityProvider } from "./google-identity";

const ATTEMPT_TTL_MS = 10 * 60 * 1000;

/** Where the browser goes next. Failures land on the page the person started from. */
export type GoogleStep =
  { ok: true; location: string } | { ok: false; location: string | null; reason: string };

interface StartOptions {
  redirectPath?: string;
  invitedUserId?: string | null;
}

/** Someone with an account, or a newcomer and the secret their browser keeps while they ask for one. */
export type GoogleArrival =
  | { kind: "member"; admission: Admission; redirectPath: string }
  | { kind: "newcomer"; token: string };

/**
 * Sign in with Google for people who have an account in the agency. Google never
 * creates one: a newcomer goes on to ask for it, as on the Register form.
 *
 *   start     on the agency's host: remember the attempt, send the browser to Google
 *   callback  on the one host Google or the shared service returns to: check the answer,
 *             find the person, hand back a one-time code to the agency's host
 *   finish    on the agency's host: same browser, code unused, then a session, the two-step
 *             page or the rest of a newcomer's request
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
    private readonly newcomers: GoogleNewcomersRepository,
    private readonly accounts: SessionsRepository,
    private readonly gate: SignInGate,
  ) {}

  async start(
    agency: AgencyRow,
    returnOrigin: string,
    { redirectPath = "/", invitedUserId = null }: StartOptions,
  ) {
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
      invitedUserId,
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
      location: `${login.returnOrigin}${login.invitedUserId ? "/accept-invitation" : "/sign-in"}?error=google`,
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

    const handoff = newToken();
    const refusal = await this.approve(agency.id, login, identity, hashToken(handoff));
    if (refusal) return failed(refusal);
    const finish = new URL(`${login.returnOrigin}/api/auth/google/finish`);
    finish.searchParams.set("code", handoff);
    return { ok: true, location: finish.toString() };
  }

  /** Records who came back, or says why they can't go on. */
  private async approve(
    agencyId: string,
    login: GoogleLoginRow,
    identity: GoogleIdentity,
    handoffHash: string,
  ): Promise<string | null> {
    const user = await this.accounts.findUserByEmail(agencyId, identity.email);
    if (login.invitedUserId && login.invitedUserId !== user?.id) return "not_the_invited";
    if (!user) {
      await this.logins.approveNewcomer(agencyId, login.id, {
        newcomerEmail: identity.email,
        newcomerName: identity.name,
        handoffHash,
      });
      return null;
    }
    if (user.status !== "active") return "no_account";
    // Once linked, only that Google account signs in, even if the address is later reused.
    if (user.googleSubject && user.googleSubject !== identity.subject) return "other_account";
    await this.logins.approve(agencyId, login.id, {
      userId: user.id,
      googleSubject: identity.subject,
      handoffHash,
    });
    return null;
  }

  async finish(
    agency: AgencyRow,
    handoff: string,
    browserToken: string | undefined,
    browser: Browser,
    actor: Actor,
  ): Promise<GoogleArrival | null> {
    const login = await this.logins.consume(agency.id, hashToken(handoff));
    if (!login || !browserToken || login.browserHash !== hashToken(browserToken)) return null;
    if (!login.userId)
      return { kind: "newcomer", token: await this.newcomers.admit(agency.id, login.id) };
    const user = await this.accounts.findActiveUser(agency.id, login.userId);
    if (!user) return null;
    const admission = await this.gate.admit(agency, user, browser, actor);
    return { kind: "member", admission, redirectPath: login.redirectPath };
  }
}
