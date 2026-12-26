import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import type {
  CreatedStaff,
  InviteStaff,
  StaffFields,
  StaffFormOptions,
  StaffMember,
  StaffPage,
  StaffQuery,
  UpdateStaff,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { isStaffRole } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { StaffMembersRepository } from "../access/staff-members.repository";
import { StaffInvitations } from "./invitations/staff-invitations.service";
import { RoleChanges } from "./role/role-changes.service";
import { reportsToLoop, StaffChoices } from "./staff-choices";
import { StaffListRepository } from "./staff-list.repository";
import { toStaffMember } from "./staff-member";
import { emailTaken, StaffPeople } from "./staff-people.service";
import { StaffWritesRepository, type UpdateOutcome } from "./staff-writes.repository";

/** A connected app sends the fields alone; the version it saw is read as it prepares. */
export type StaffEdit = StaffFields & Partial<Omit<UpdateStaff, keyof StaffFields>>;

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
    private readonly people: StaffPeople,
    private readonly choices: StaffChoices,
    private readonly roles: RoleChanges,
    private readonly invitations: StaffInvitations,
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
    await this.people.assertEmailFree(agencyId, input.email);
    return placement;
  }

  async invite(
    agency: AgencyRow,
    inviter: UserRow,
    input: InviteStaff,
    actor: Actor,
  ): Promise<CreatedStaff> {
    await this.prepareInvite(agency.id, input);
    const outcome = await this.writes.invite(agency.id, input, actor);
    if (outcome.kind === "email_taken") throw emailTaken();
    await this.invitations.email(agency, inviter, input, outcome.token);
    return { id: outcome.id };
  }

  async prepareUpdate(
    agencyId: string,
    viewerId: string,
    id: string,
    fields: StaffEdit | Pick<StaffFields, "reportsToId">,
  ) {
    const pair = await this.people.allowed(agencyId, viewerId, id, "edit");
    const { row, viewer, target } = pair;
    if (!row.role || !isStaffRole(row.role)) throw notFound();
    const input: StaffEdit =
      "role" in fields
        ? fields
        : { ...fields, name: row.name, departmentId: row.departmentId, role: row.role };
    if (input.version !== undefined && input.version !== row.version) throw staffChanged();
    if (input.role !== row.role) {
      this.people.assertMay(pair, "role");
      await this.roles.assertSettled(agencyId, row, input);
    }
    if (input.reportsToId !== row.managerId) this.people.assertMay(pair, "manager");
    const placement = await this.choices.assertValid(agencyId, row, input);
    return { row, viewer, target, input, placement };
  }

  /** The details, and what a new role does to client teams and permissions, all or nothing. */
  async update(
    agencyId: string,
    viewerId: string,
    id: string,
    edit: StaffEdit,
    actor: Actor,
  ): Promise<StaffMember> {
    const { viewer, row, input } = await this.prepareUpdate(agencyId, viewerId, id, edit);
    await this.writes.atomically(agencyId, async () => {
      if (input.role !== row.role) await this.roles.settle(agencyId, row, input, actor);
      const outcome = await this.writes.update(agencyId, id, input, row.version, actor);
      if (outcome !== "saved") throw refusalOf(outcome);
    });
    return this.people.member(agencyId, viewer, id);
  }
}

const staffChanged = () =>
  new ConflictException({
    code: "staff_changed",
    message: "Someone else changed this person. Reload to see their changes.",
  });

function refusalOf(
  outcome: Exclude<UpdateOutcome, "saved">,
): ConflictException | BadRequestException {
  return outcome === "stale" ? staffChanged() : reportsToLoop();
}
