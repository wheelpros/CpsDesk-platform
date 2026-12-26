import { ConflictException, Injectable } from "@nestjs/common";
import type { StaffMember } from "@cpsdesk/contracts";
import { staffActionRefusal, type StaffAction } from "@cpsdesk/permissions";
import { isUuid, notFound } from "../../../core/http/not-found";
import { StaffMembersRepository, type Staffer } from "../access/staff-members.repository";
import { staffRefusal } from "../access/staff-refusal";
import { StaffListRepository, type StaffRow } from "./staff-list.repository";
import { toStaffMember } from "./staff-member";

export interface StaffPair {
  row: StaffRow;
  viewer: Staffer;
  target: Staffer;
}

/** The person a staff change is about, whoever makes it, and whether they may. */
@Injectable()
export class StaffPeople {
  constructor(
    private readonly list: StaffListRepository,
    private readonly members: StaffMembersRepository,
  ) {}

  async pair(agencyId: string, viewerId: string, id: string): Promise<StaffPair> {
    const row = isUuid(id) ? await this.list.find(agencyId, id) : null;
    if (!row) throw notFound();
    const people = await this.members.findMany(agencyId, [viewerId, id]);
    return { row, viewer: people.get(viewerId)!, target: people.get(id)! };
  }

  /** The pair, refused unless the viewer may do this to them. */
  async allowed(agencyId: string, viewerId: string, id: string, action: StaffAction) {
    const pair = await this.pair(agencyId, viewerId, id);
    this.assertMay(pair, action);
    return pair;
  }

  assertMay({ viewer, target }: Pick<StaffPair, "viewer" | "target">, action: StaffAction) {
    const refusal = staffActionRefusal(viewer, target, action);
    if (refusal) throw staffRefusal(refusal);
  }

  /** Refused when someone here has the address, saying when it is staff who were deactivated. */
  async assertEmailFree(agencyId: string, email: string): Promise<void> {
    const holder = await this.list.holderOf(agencyId, email);
    if (!holder) return;
    throw holder.kind === "staff" && holder.status === "deactivated"
      ? new ConflictException({
          code: "email_deactivated",
          message: "This email belongs to a deactivated staff member here",
        })
      : emailTaken();
  }

  async member(agencyId: string, viewer: Staffer, id: string): Promise<StaffMember> {
    const row = await this.list.find(agencyId, id);
    const target = await this.members.find(agencyId, id);
    return toStaffMember(row!, viewer, target!);
  }
}

export const emailTaken = () =>
  new ConflictException({
    code: "email_taken",
    message: "This email already has an account here",
  });

export const staffDeactivated = () =>
  new ConflictException({
    code: "staff_deactivated",
    message: "Reactivate them first",
  });
