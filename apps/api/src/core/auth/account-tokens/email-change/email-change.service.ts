import { ConflictException, GoneException, Inject, Injectable } from "@nestjs/common";
import type { EmailChange } from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { Locale } from "@cpsdesk/contracts";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../../config";
import { MailService } from "../../../mail/mail.service";
import { SecurityMailer } from "../../security-emails/security-mailer";
import { hashToken } from "../../tokens";
import { AccountTokensRepository } from "../account-tokens.repository";
import { agencyNameIn } from "../agency-name";
import { LINK_GONE } from "../password-reset/password-reset.service";
import { emailChangeEmail } from "./email-change.email";
import { EmailChangeRepository } from "./email-change.repository";

const LINK_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A new address for an account counts once the person opens a link sent to it. */
@Injectable()
export class EmailChangeService {
  constructor(
    private readonly tokens: AccountTokensRepository,
    private readonly changes: EmailChangeRepository,
    private readonly mail: MailService,
    private readonly security: SecurityMailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async request(
    agency: AgencyRow,
    person: { id: string; name: string; locale: Locale | null },
    newEmail: string,
    actor: Actor,
  ): Promise<void> {
    const token = await this.tokens.issue(
      agency.id,
      {
        userId: person.id,
        purpose: "email_change",
        newEmail,
        createdBy: actor.userId,
        expiresAt: new Date(Date.now() + LINK_DAYS * DAY_MS),
      },
      actor,
      "staff.email_change_requested",
    );
    await afterCommit(async () =>
      this.mail.sendInBackground(
        agency.id,
        emailChangeEmail({
          locale: person.locale ?? agency.defaultLocale,
          brand: { name: agencyNameIn(agency, person.locale), color: agency.brandColor },
          to: { email: newEmail, name: person.name },
          // In the fragment, so the secret never reaches a server log or a Referer header.
          url: webUrlOf(this.config, agency.subdomain, `/confirm-email#token=${token}`),
          days: LINK_DAYS,
        }),
      ),
    );
  }

  async details(agencyId: string, token: string): Promise<EmailChange> {
    const found = await this.tokens.findLive(agencyId, hashToken(token), "email_change");
    if (!found) throw new GoneException(LINK_GONE);
    return { name: found.user.name, email: found.token.newEmail! };
  }

  async confirm(agency: AgencyRow, token: string, actor: Actor): Promise<void> {
    const outcome = await this.changes.confirm(agency.id, hashToken(token), actor);
    if (outcome.kind === "gone") throw new GoneException(LINK_GONE);
    if (outcome.kind === "taken") {
      throw new ConflictException({
        code: "email_taken",
        message: "This email already has an account here",
      });
    }
    this.security.send(agency, outcome.before, "emailChanged");
  }
}
