import {
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AcceptInvitation, Invitation, SendInvitation } from "@cpsdesk/contracts";
import { hasJoined, type Actor, type AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../../config";
import { MailService } from "../../../mail/mail.service";
import { hashPassword } from "../../password";
import { SessionsRepository, type UserRow } from "../../sessions/sessions.repository";
import { hashToken, newToken } from "../../tokens";
import { AccountTokensRepository } from "../account-tokens.repository";
import { invitationEmail } from "./invitation.email";
import { agencyNameIn } from "../agency-name";
import { LINK_GONE } from "../password-reset/password-reset.service";

const INVITATION_DAYS = 7;

/**
 * Invitations: a person added to the agency without a password gets a link
 * to choose one. Sending is here so the people screens (and later the AI
 * tools) share it.
 */
@Injectable()
export class InvitationService {
  constructor(
    private readonly tokens: AccountTokensRepository,
    private readonly accounts: SessionsRepository,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Sends a fresh link; any earlier one stops working. No inviter means the
   * platform itself, inviting the first Director of a new agency.
   */
  async send(agency: AgencyRow, input: SendInvitation, inviter: UserRow | null, actor: Actor) {
    const user = await this.accounts.findUserByEmail(agency.id, input.email);
    if (!user || user.status !== "active") throw new NotFoundException("Not found");
    if (hasJoined(user))
      throw new ConflictException("This person has already set up their account");

    const token = newToken();
    await this.tokens.issue(
      agency.id,
      {
        userId: user.id,
        purpose: "invite",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + INVITATION_DAYS * 24 * 60 * 60 * 1000),
        createdBy: inviter?.id ?? null,
      },
      actor,
      "auth.invitation_sent",
    );
    this.mail.sendInBackground(
      invitationEmail({
        locale: user.locale ?? agency.defaultLocale,
        brand: { name: agencyNameIn(agency, user.locale), color: agency.brandColor },
        to: { email: user.email, name: user.name },
        inviter: inviter?.name ?? null,
        url: webUrlOf(this.config, agency.subdomain, `/accept-invitation#token=${token}`),
        days: INVITATION_DAYS,
      }),
    );
  }

  async details(agencyId: string, token: string): Promise<Invitation> {
    const found = await this.tokens.findLive(agencyId, hashToken(token), "invite");
    if (!found) throw new GoneException(LINK_GONE);
    const invitedBy = found.token.createdBy
      ? await this.tokens.nameOf(agencyId, found.token.createdBy)
      : null;
    return { email: found.user.email, name: found.user.name, invitedBy };
  }

  /** Sets the name and first password; the caller signs the person in. */
  async accept(agencyId: string, input: AcceptInvitation, actor: Actor): Promise<UserRow> {
    const user = await this.tokens.setPasswordWithToken(
      agencyId,
      {
        tokenHash: hashToken(input.token),
        purpose: "invite",
        passwordHash: await hashPassword(input.password),
        name: input.name,
      },
      actor,
      "auth.invitation_accepted",
    );
    if (!user) throw new GoneException(LINK_GONE);
    return user;
  }
}
