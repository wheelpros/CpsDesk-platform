import { BadRequestException, Injectable } from "@nestjs/common";
import {
  HELD_SHOWN,
  type SetStaffActive,
  type StaffHoldings,
  type StaffMember,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { isUuid } from "../../../../core/http/not-found";
import type { HeldWork, StaffWork } from "../../../../core/staff-work/staff-work";
import { ClientWork } from "../../../clients/handover/client-work.service";
import { MeetingWork } from "../../../meetings/handover/meeting-work.service";
import { ProjectWork } from "../../../projects/handover/project-work.service";
import { ReviewWork } from "../../../reports/handover/review-work.service";
import { StaffPeople } from "../staff-people.service";
import { StaffLeavingRepository } from "./staff-leaving.repository";

/**
 * When someone leaves: what they hold, who takes it over, and their access.
 * Each module answers for its own work.
 */
@Injectable()
export class StaffLeaving {
  private readonly work: readonly StaffWork[];

  constructor(
    private readonly people: StaffPeople,
    private readonly leaving: StaffLeavingRepository,
    clients: ClientWork,
    projects: ProjectWork,
    reviews: ReviewWork,
    meetings: MeetingWork,
  ) {
    this.work = [clients, projects, reviews, meetings];
  }

  async holdings(
    agencyId: string,
    viewerId: string,
    id: string,
    toId: string | undefined,
  ): Promise<StaffHoldings> {
    await this.people.allowed(agencyId, viewerId, id, "active");
    const from = (await this.leaving.user(agencyId, id))!;
    const to = toId ? await this.successor(agencyId, id, toId) : null;
    const held = await Promise.all(
      this.work.map(async (work) => ({
        area: work.area,
        items: await work.heldBy(agencyId, from, to),
      })),
    );
    return {
      areas: held
        .filter(({ items }) => items.length)
        .map(({ area, items }) => ({
          area,
          count: items.length,
          moving: items.filter((item) => item.moves).length,
          items: items.slice(0, HELD_SHOWN).map(toHeldItem),
        })),
      successors: await this.leaving.successorsTo(agencyId, id),
    };
  }

  /** Whether someone could take this person's work over. */
  async canTakeOver(agencyId: string, leaverId: string, id: string): Promise<boolean> {
    return Boolean(await this.findSuccessor(agencyId, leaverId, id));
  }

  async setActive(
    agency: AgencyRow,
    viewer: UserRow,
    id: string,
    { active, handOverToId }: SetStaffActive,
    actor: Actor,
  ): Promise<StaffMember> {
    const pair = await this.people.allowed(agency.id, viewer.id, id, "active");
    const to = active || !handOverToId ? null : await this.successor(agency.id, id, handOverToId);
    await this.leaving.atomically(agency.id, async () => {
      const change = { active, handedOverTo: to?.id ?? null };
      const changed = await this.leaving.setActive(agency.id, id, change, actor);
      if (!changed || !to) return;
      const from = (await this.leaving.user(agency.id, id))!;
      // One after another: they share the change's one connection.
      for (const work of this.work) await work.handOver({ agency, from, to, by: viewer, actor });
    });
    return this.people.member(agency.id, pair.viewer, id);
  }

  private async successor(agencyId: string, leaverId: string, id: string): Promise<UserRow> {
    const found = await this.findSuccessor(agencyId, leaverId, id);
    if (found) return found;
    throw new BadRequestException({
      code: "successor_unavailable",
      message: "handOverToId: Choose an active staff member who has signed in",
    });
  }

  private async findSuccessor(agencyId: string, leaverId: string, id: string) {
    if (!isUuid(id) || id === leaverId) return null;
    return this.leaving.successor(agencyId, id);
  }
}

const toHeldItem = ({ at, ...item }: HeldWork) => ({ ...item, at: at?.toISOString() ?? null });
