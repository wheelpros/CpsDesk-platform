import { GoneException, Inject, Injectable } from "@nestjs/common";
import type { CompletePasswordReset, RequestPasswordReset } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../../config";
import { MailService } from "../../../mail/mail.service";
import { hashPassword } from "../../password";
import { SecurityMailer } from "../../security-emails/security-mailer";
import type { Browser } from "../../sessions/browser-sessions";
import { SessionsRepository } from "../../sessions/sessions.repository";
import { hashToken, newToken } from "../../tokens";
import { AccountTokensRepository } from "../account-tokens.repository";
import { agencyNameIn } from "../agency-name";
import { passwordResetEmail } from "./password-reset.email";

const LINK_MINUTES = 30;
/** One email per person per minute, however often the form is sent. */
const RESEND_AFTER_MS = 60 * 1000;

export const LINK_GONE = "This link has expired or has already been used. Ask for a new one.";

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly tokens: AccountTokensRepository,
    private readonly accounts: SessionsRepository,
    private readonly mail: MailService,
    private readonly security: SecurityMailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Emails a link when the address belongs to an active account here, and
   * does nothing otherwise. The caller answers the same either way.
   */
  async request(agency: AgencyRow, input: RequestPasswordReset, actor: Actor): Promise<void> {
    const user = await this.accounts.findUserByEmail(agency.id, input.email);
    if (!user || user.status !== "active") return;
    const last = await this.tokens.lastIssuedAt(agency.id, user.id, "password_reset");
    if (last && Date.now() - last.getTime() < RESEND_AFTER_MS) return;

    const token = newToken();
    await this.tokens.issue(
      agency.id,
      {
        userId: user.id,
        purpose: "password_reset",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + LINK_MINUTES * 60 * 1000),
        createdBy: null,
      },
      { ...actor, userId: user.id },
      "auth.password_reset_requested",
    );
    this.mail.sendInBackground(
      passwordResetEmail({
        locale: user.locale ?? agency.defaultLocale,
        brand: { name: agencyNameIn(agency, user.locale), color: agency.brandColor },
        to: { email: user.email, name: user.name },
        // In the fragment, so the secret never reaches a server log or a Referer header.
        url: webUrlOf(this.config, agency.subdomain, `/reset-password#token=${token}`),
        minutes: LINK_MINUTES,
      }),
    );
  }

  async check(agencyId: string, token: string): Promise<void> {
    const found = await this.tokens.findLive(agencyId, hashToken(token), "password_reset");
    if (!found) throw new GoneException(LINK_GONE);
  }

  /** Sets the new password and signs the person out everywhere, so a thief's session ends too. */
  async complete(
    agency: AgencyRow,
    input: CompletePasswordReset,
    browser: Browser,
    actor: Actor,
  ): Promise<void> {
    const user = await this.tokens.setPasswordWithToken(
      agency.id,
      {
        tokenHash: hashToken(input.token),
        purpose: "password_reset",
        passwordHash: await hashPassword(input.password),
      },
      actor,
      "auth.password_reset",
    );
    if (!user) throw new GoneException(LINK_GONE);
    this.security.send(agency, user, "passwordChanged", browser.userAgent);
  }
}
