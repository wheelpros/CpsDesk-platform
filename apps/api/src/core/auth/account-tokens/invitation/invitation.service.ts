import { ConflictException, GoneException, Injectable, NotFoundException } from "@nestjs/common";
import type { AcceptInvitation, Invitation } from "@cpsdesk/contracts";
import { hasJoined, type Actor, type AgencyRow } from "@cpsdesk/db";
import { hashPassword } from "../../password";
import { SessionsRepository, type UserRow } from "../../sessions/sessions.repository";
import { hashToken } from "../../tokens";
import { AccountTokensRepository } from "../account-tokens.repository";
import { InvitationMailer } from "./invitation.mailer";
import { STAFF_INVITATION_DAYS } from "./invitation-lifetimes";
import { LINK_GONE } from "../password-reset/password-reset.service";

const DAY_MS = 24 * 60 * 60 * 1000;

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
    private readonly mailer: InvitationMailer,
  ) {}

  /**
   * Sends a fresh link; any earlier one stops working. No inviter means the
   * platform itself, inviting the first Director of a new agency.
   */
  async send(agency: AgencyRow, input: { email: string }, inviter: UserRow | null, actor: Actor) {
    const user = await this.accounts.findUserByEmail(agency.id, input.email);
    if (!user || user.status !== "active") throw new NotFoundException("Not found");
    if (hasJoined(user))
      throw new ConflictException("This person has already set up their account");

    const days = STAFF_INVITATION_DAYS;
    const token = await this.tokens.issue(
      agency.id,
      {
        userId: user.id,
        purpose: "invite",
        expiresAt: new Date(Date.now() + days * DAY_MS),
        createdBy: inviter?.id ?? null,
      },
      actor,
      "auth.invitation_sent",
    );
    this.mailer.send(agency, { to: user, inviter: inviter?.name ?? null, token, days });
  }

  async details(agencyId: string, token: string): Promise<Invitation> {
    const found = await this.live(agencyId, token);
    const invitedBy = found.token.createdBy
      ? await this.tokens.nameOf(agencyId, found.token.createdBy)
      : null;
    return { email: found.user.email, name: found.user.name, invitedBy };
  }

  async invitedUserId(agencyId: string, token: string): Promise<string> {
    return (await this.live(agencyId, token)).user.id;
  }

  /** Sets the name and first password; the caller signs the person in. */
  async accept(agencyId: string, input: AcceptInvitation, actor: Actor): Promise<UserRow> {
    const user = await this.tokens.redeem(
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

  private async live(agencyId: string, token: string) {
    const found = await this.tokens.findLive(agencyId, hashToken(token), "invite");
    if (!found) throw new GoneException(LINK_GONE);
    return found;
  }
}
