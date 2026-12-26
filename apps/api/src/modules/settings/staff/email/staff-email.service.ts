import { Injectable } from "@nestjs/common";
import type { StaffMember } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { EmailChangeService } from "../../../../core/auth/account-tokens/email-change/email-change.service";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { alreadyJoined, StaffInvitations } from "../invitations/staff-invitations.service";
import { emailTaken, staffDeactivated, StaffPeople } from "../staff-people.service";
import { StaffEmailRepository } from "./staff-email.repository";

/**
 * Correcting a staff member's email. Someone who never joined gets their
 * invitation at the new address at once; someone who did keeps the old one
 * until the new one is confirmed, so a typo can't lock them out.
 */
@Injectable()
export class StaffEmail {
  constructor(
    private readonly people: StaffPeople,
    private readonly emails: StaffEmailRepository,
    private readonly invitations: StaffInvitations,
    private readonly changes: EmailChangeService,
  ) {}

  async change(
    agency: AgencyRow,
    viewer: UserRow,
    id: string,
    email: string,
    actor: Actor,
  ): Promise<StaffMember> {
    const pair = await this.people.allowed(agency.id, viewer.id, id, "edit");
    const { row } = pair;
    if (row.status === "deactivated") throw staffDeactivated();
    if (email !== row.email.toLowerCase()) {
      await this.people.assertEmailFree(agency.id, email);
      if (row.status === "active") await this.changes.request(agency, row, email, actor);
      else await this.correctInvited(agency, viewer, row, email, actor);
    }
    return this.people.member(agency.id, pair.viewer, id);
  }

  async cancel(agencyId: string, viewerId: string, id: string, actor: Actor): Promise<StaffMember> {
    const { viewer } = await this.people.allowed(agencyId, viewerId, id, "edit");
    await this.emails.cancelChange(agencyId, id, actor);
    return this.people.member(agencyId, viewer, id);
  }

  private async correctInvited(
    agency: AgencyRow,
    viewer: UserRow,
    person: { id: string; name: string },
    email: string,
    actor: Actor,
  ): Promise<void> {
    const outcome = await this.emails.correctInvited(agency.id, person.id, email, actor);
    if (outcome.kind === "email_taken") throw emailTaken();
    if (outcome.kind === "joined") throw alreadyJoined();
    await this.invitations.email(agency, viewer, { name: person.name, email }, outcome.token);
  }
}
