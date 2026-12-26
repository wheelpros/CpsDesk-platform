import { Injectable } from "@nestjs/common";
import { isTeamRole } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { Handover, HeldWork, StaffWork } from "../../../core/staff-work/staff-work";
import { ClientTeamNotifier } from "../staff/client-team.notifier";
import { ClientWorkRepository } from "./client-work.repository";

/**
 * The client teams a staff member is on. A place on a team belongs to a role,
 * so only someone with the same role can take it over.
 */
@Injectable()
export class ClientWork implements StaffWork {
  readonly area = "clients";

  constructor(
    private readonly work: ClientWorkRepository,
    private readonly notifier: ClientTeamNotifier,
  ) {}

  async heldBy(agencyId: string, from: UserRow, to: UserRow | null): Promise<HeldWork[]> {
    const clients = await this.work.clientsOf(agencyId, from.id);
    const moves = !!to && canReplace(from, to);
    return clients.map(({ id, name }) => ({ id, title: name, at: null, moves, clashes: false }));
  }

  async handOver({ agency, from, to, by, actor }: Handover): Promise<void> {
    const { role } = to;
    if (!isTeamRole(role) || !canReplace(from, to)) return;
    const joined = await this.work.replace(agency.id, from.id, to.id, actor);
    for (const client of joined) {
      await this.notifier.joined(agency.id, client, { userId: to.id, role }, by);
    }
  }
}

const canReplace = (from: UserRow, to: UserRow) => isTeamRole(to.role) && to.role === from.role;
