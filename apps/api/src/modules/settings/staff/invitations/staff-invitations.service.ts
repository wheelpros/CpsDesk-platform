import { ConflictException, Injectable } from "@nestjs/common";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import { InvitationMailer } from "../../../../core/auth/account-tokens/invitation/invitation.mailer";
import { STAFF_INVITATION_DAYS } from "../../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { staffDeactivated, StaffPeople } from "../staff-people.service";
import { StaffInvitationsRepository, type KeptBy } from "./staff-invitations.repository";

/** Sending an invitation again, and taking one back. */
@Injectable()
export class StaffInvitations {
  constructor(
    private readonly people: StaffPeople,
    private readonly invitations: StaffInvitationsRepository,
    private readonly mailer: InvitationMailer,
  ) {}

  /** Who would get the new link, if the viewer may send one. */
  async prepareResend(agencyId: string, viewerId: string, id: string) {
    const { row } = await this.people.allowed(agencyId, viewerId, id, "edit");
    if (row.status === "deactivated") throw staffDeactivated();
    return row;
  }

  async resend(agency: AgencyRow, inviter: UserRow, id: string, actor: Actor): Promise<void> {
    const row = await this.prepareResend(agency.id, inviter.id, id);
    const outcome = await this.invitations.reissue(agency.id, id, actor);
    if (outcome.kind === "joined") throw alreadyJoined();
    if (outcome.kind === "too_soon") {
      throw new ConflictException({
        code: "invitation_too_soon",
        message: "An invitation was just sent. Wait a minute before sending another.",
      });
    }
    await this.email(agency, inviter, row, outcome.token);
  }

  /** Whose invitation would be taken back, if the viewer may and nothing holds the account here. */
  async prepareCancel(agencyId: string, viewerId: string, id: string) {
    const { row } = await this.people.allowed(agencyId, viewerId, id, "remove");
    assertRemovable(await this.invitations.keptBy(agencyId, id));
    return row;
  }

  /** Removes the account that never signed in, so its email is free again. */
  async cancel(agencyId: string, viewerId: string, id: string, actor: Actor): Promise<void> {
    await this.people.allowed(agencyId, viewerId, id, "remove");
    assertRemovable(await this.invitations.remove(agencyId, id, actor));
  }

  async email(
    agency: AgencyRow,
    inviter: UserRow,
    person: { name: string; email: string },
    token: string,
  ): Promise<void> {
    await afterCommit(async () =>
      this.mailer.send(agency, {
        to: { email: person.email, name: person.name, locale: null },
        inviter: inviter.name,
        token,
        days: STAFF_INVITATION_DAYS,
      }),
    );
  }
}

function assertRemovable(keptBy: KeptBy | null): void {
  if (keptBy === "joined") throw alreadyJoined();
  if (keptBy === "in_use") {
    throw new ConflictException({
      code: "invitation_in_use",
      message: "They already have work here. Deactivate them instead.",
    });
  }
}

export const alreadyJoined = () =>
  new ConflictException({ code: "already_joined", message: "They have already signed in" });
