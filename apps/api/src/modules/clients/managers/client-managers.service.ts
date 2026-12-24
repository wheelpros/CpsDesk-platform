import { ConflictException, Injectable } from "@nestjs/common";
import type { ManagerChoice, StaffRoleChange } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isSoleTeamRole, isTeamRole } from "@cpsdesk/permissions";
import { ClientManagersRepository } from "./client-managers.repository";

type ClientEffects = Pick<StaffRoleChange, "clients" | "conflicts" | "leftWithout">;
interface Person {
  id: string;
  role: string | null;
}

/** A client has one Account Manager; a role given in Settings must not make it two. */
@Injectable()
export class ClientManagers {
  constructor(private readonly managers: ClientManagersRepository) {}

  /** What a new role does to the clients a person works on. */
  async effectsOf(agencyId: string, person: Person, role: string): Promise<ClientEffects> {
    const clients = await this.managers.clientsOf(agencyId, person.id);
    const becomes = isSole(role) && !isSole(person.role);
    const stops = isSole(person.role) && !isSole(role);
    return {
      clients: clients.map(named),
      conflicts: becomes
        ? clients.flatMap((client) =>
            client.manager ? [{ client: named(client), manager: client.manager }] : [],
          )
        : [],
      leftWithout: stops ? clients.filter((client) => !client.manager).map(named) : [],
    };
  }

  /** Refused while any client would have two and nobody chose between them. */
  async settle(
    agencyId: string,
    person: Person,
    role: string,
    choices: readonly ManagerChoice[],
    actor: Actor,
  ): Promise<void> {
    if (!isSole(role) || isSole(person.role)) return;
    const open = await this.managers.settle(agencyId, person.id, choices, actor);
    if (open.length) throw managerConflict();
  }
}

export const managerConflict = () =>
  new ConflictException({
    code: "account_manager_conflict",
    message:
      "Some of their clients already have an Account Manager. Choose who stays on each in Settings.",
  });

const isSole = (role: string | null) => isTeamRole(role) && isSoleTeamRole(role);
const named = ({ id, name }: { id: string; name: string }) => ({ id, name });
