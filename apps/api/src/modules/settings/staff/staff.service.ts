import { ConflictException, Injectable } from "@nestjs/common";
import type {
  CreatedStaff,
  InviteStaff,
  StaffFormOptions,
  StaffMember,
  StaffPage,
  StaffQuery,
  UpdateStaff,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import { isStaffRole, staffActionRefusal, type StaffAction } from "@cpsdesk/permissions";
import { InvitationMailer } from "../../../core/auth/account-tokens/invitation/invitation.mailer";
import { STAFF_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { staffRefusal } from "../access/staff-refusal";
import { StaffMembersRepository, type Staffer } from "../access/staff-members.repository";
import { StaffChoices } from "./staff-choices";
import { StaffListRepository, type StaffRow } from "./staff-list.repository";
import { toStaffMember } from "./staff-member";
import { StaffWritesRepository } from "./staff-writes.repository";

/**
 * Settings > Staff is reserved for the Director. Staff rules still protect
 * the Director from editing their own role, manager or access.
 */
@Injectable()
export class StaffService {
  constructor(
    private readonly list: StaffListRepository,
    private readonly writes: StaffWritesRepository,
    private readonly members: StaffMembersRepository,
    private readonly choices: StaffChoices,
    private readonly mailer: InvitationMailer,
  ) {}

  async page(agencyId: string, viewerId: string, query: StaffQuery): Promise<StaffPage> {
    const page = await this.list.page(agencyId, query);
    const people = await this.members.findMany(agencyId, [
      viewerId,
      ...page.items.map((row) => row.id),
    ]);
    const viewer = people.get(viewerId)!;
    return {
      ...page,
      items: page.items.map((row) => toStaffMember(row, viewer, people.get(row.id)!)),
    };
  }

  async options(agencyId: string): Promise<StaffFormOptions> {
    return this.list.options(agencyId);
  }

  async prepareInvite(agencyId: string, input: InviteStaff) {
    const placement = await this.choices.assertValid(agencyId, null, input);
    if (await this.list.emailTaken(agencyId, input.email)) throw new ConflictException();
    return placement;
  }

  async invite(
    agency: AgencyRow,
    inviter: UserRow,
    input: InviteStaff,
    actor: Actor,
  ): Promise<CreatedStaff> {
    await this.choices.assertValid(agency.id, null, input);
    const outcome = await this.writes.invite(agency.id, input, actor);
    if (outcome.kind === "email_taken") {
      throw new ConflictException({
        code: "email_taken",
        message: "This email already has an account here",
      });
    }
    await afterCommit(async () => this.sendInvitation(agency, inviter, input, outcome.token));
    return { id: outcome.id };
  }

  async prepareUpdate(
    agencyId: string,
    viewerId: string,
    id: string,
    fields: UpdateStaff | Pick<UpdateStaff, "reportsToId">,
  ) {
    const { viewer, target, row } = await this.pair(agencyId, viewerId, id);
    this.assertMay(viewer, target, "edit");
    if (!row.role || !isStaffRole(row.role)) throw notFound();
    const input =
      "role" in fields
        ? fields
        : {
            ...fields,
            name: row.name,
            departmentId: row.departmentId,
            role: row.role,
          };
    if (input.role !== row.role) this.assertMay(viewer, target, "role");
    if (input.reportsToId !== row.managerId) this.assertMay(viewer, target, "manager");
    const placement = await this.choices.assertValid(agencyId, row, input);
    return { row, viewer, target, input, placement };
  }

  async update(
    agencyId: string,
    viewerId: string,
    id: string,
    input: UpdateStaff,
    actor: Actor,
  ): Promise<StaffMember> {
    const { viewer } = await this.prepareUpdate(agencyId, viewerId, id, input);
    await this.writes.update(agencyId, id, input, actor);
    return this.member(agencyId, viewer, id);
  }

  async prepareActive(agencyId: string, viewerId: string, id: string) {
    const pair = await this.pair(agencyId, viewerId, id);
    this.assertMay(pair.viewer, pair.target, "active");
    return pair;
  }

  async setActive(
    agencyId: string,
    viewerId: string,
    id: string,
    active: boolean,
    actor: Actor,
  ): Promise<StaffMember> {
    const { viewer } = await this.prepareActive(agencyId, viewerId, id);
    await this.writes.setActive(agencyId, id, active, actor);
    return this.member(agencyId, viewer, id);
  }

  async prepareResend(agencyId: string, viewerId: string, id: string): Promise<StaffRow> {
    const { viewer, target, row } = await this.pair(agencyId, viewerId, id);
    this.assertMay(viewer, target, "edit");
    return row;
  }

  async resendInvitation(
    agency: AgencyRow,
    inviter: UserRow,
    id: string,
    actor: Actor,
  ): Promise<void> {
    const row = await this.prepareResend(agency.id, inviter.id, id);
    const token = await this.writes.reissueInvitation(agency.id, id, actor);
    if (!token)
      throw new ConflictException({
        code: "already_joined",
        message: "They have already signed in",
      });
    this.sendInvitation(agency, inviter, row, token);
  }

  private async pair(agencyId: string, viewerId: string, id: string) {
    const row = isUuid(id) ? await this.list.find(agencyId, id) : null;
    if (!row) throw notFound();
    const people = await this.members.findMany(agencyId, [viewerId, id]);
    return { row, viewer: people.get(viewerId)!, target: people.get(id)! };
  }

  private async member(agencyId: string, viewer: Staffer, id: string): Promise<StaffMember> {
    const row = await this.list.find(agencyId, id);
    const target = await this.members.find(agencyId, id);
    return toStaffMember(row!, viewer, target!);
  }

  private assertMay(viewer: Staffer, target: Staffer, action: StaffAction) {
    const refusal = staffActionRefusal(viewer, target, action);
    if (refusal) throw staffRefusal(refusal);
  }

  private sendInvitation(
    agency: AgencyRow,
    inviter: UserRow,
    person: { name: string; email: string },
    token: string,
  ) {
    this.mailer.send(agency, {
      to: { email: person.email, name: person.name, locale: null },
      inviter: inviter.name,
      token,
      days: STAFF_INVITATION_DAYS,
    });
  }
}
