import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import { staffReads } from "../../../core/permissions/staff-reads";
import type { Handover, HeldWork, StaffWork } from "../../../core/staff-work/staff-work";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { MeetingWorkRepository } from "./meeting-work.repository";

/**
 * The meetings a staff member would have hosted. One that overlaps another
 * still moves, marked as a clash: a client is waiting for it either way.
 */
@Injectable()
export class MeetingWork implements StaffWork {
  readonly area = "meetings";

  constructor(
    private readonly work: MeetingWorkRepository,
    private readonly permissions: PermissionService,
    private readonly notifier: MeetingNotifier,
  ) {}

  async heldBy(agencyId: string, from: UserRow, to: UserRow | null): Promise<HeldWork[]> {
    const moves = !!to && (await this.canHost(agencyId, to));
    const hosted = await this.work.hostedBy(agencyId, from.id, moves ? to.id : null);
    return hosted.map(({ id, topic, startsAt, clashes }) => ({
      id,
      title: topic,
      at: startsAt,
      moves,
      clashes,
    }));
  }

  async handOver({ agency, from, to, by, actor }: Handover): Promise<void> {
    if (!(await this.canHost(agency.id, to))) return;
    const moved = await this.work.replace(agency.id, from.id, to.id, actor);
    for (const id of moved) await this.notifier.hostChanged(agency, id, by.id);
  }

  private canHost(agencyId: string, person: UserRow): Promise<boolean> {
    return this.permissions.can(agencyId, person, staffReads.meetings);
  }
}
