import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { ClientAccountsService } from "./accounts/client-accounts.service";
import { ClientsService } from "./clients.service";
import { ClientDetailsService } from "./details/client-details.service";
import { ClientInvitesService } from "./invitations/client-invites.service";
import { ClientStaffService } from "./staff/client-staff.service";

@Injectable()
export class ClientRecordChanges {
  constructor(
    private readonly clients: ClientsService,
    private readonly invites: ClientInvitesService,
    private readonly details: ClientDetailsService,
    private readonly staff: ClientStaffService,
    private readonly accounts: ClientAccountsService,
  ) {}

  tools() {
    return [this.create(), this.update(), this.assign(), this.unassign(), this.removePerson()];
  }

  private create() {
    return change(
      "create_client",
      "Add a client and email its owner a link to choose a password.",
      async ({ agency, user, actor }, input) => {
        await this.invites.assertFree(agency.id, input.ownerEmail);
        return {
          state: null,
          apply: async () => (await this.invites.invite(agency, user, input, actor)).id,
        };
      },
      (holds) => holds.has("clients.approve"),
    );
  }

  private update() {
    return change(
      "update_client",
      "Change a client's company name, legal name, phone, WhatsApp, website or description. Leave out what stays the same.",
      async ({ agency, user, actor }, { id, ...changes }) => {
        const { account } = await this.clients.visible(agency.id, user, id);
        const { legalName, phone, whatsapp, website, description } = account;
        const current = {
          company: account.name,
          legalName,
          phone,
          whatsapp,
          website,
          description,
        };
        const given = Object.entries(changes).filter(([, value]) => value !== undefined);
        requireChange(given.length);
        const input = { ...current, ...Object.fromEntries(given) };
        return {
          state: current,
          names: { [id]: account.name },
          about: current,
          apply: async () => (await this.details.update(agency.id, user, id, input, actor)).id,
        };
      },
      (holds) => holds.has("clients.edit"),
    );
  }

  private assign() {
    return change(
      "assign_client_staff",
      "Put a staff member on a client's team. A client has one account manager, so a new one replaces the current one.",
      async ({ agency, user, actor }, { id, userId }) => {
        const { account, role, replaced, isMember } = await this.staff.prepareAdd(
          agency.id,
          user,
          id,
          userId,
        );
        requireChange(!isMember);
        return {
          state: [account.name, role, replaced.map((member) => member.id)],
          names: { [id]: account.name },
          about: { role, replaces: replaced.map((member) => member.name) },
          apply: async () => {
            await this.staff.add(agency.id, user, id, userId, actor);
            return id;
          },
        };
      },
    );
  }

  private unassign() {
    return change(
      "remove_client_staff",
      "Take a staff member off a client's team.",
      async ({ agency, user, actor }, { id, userId }) => {
        const { account, member } = await this.staff.prepareRemove(agency.id, user, id, userId);
        return {
          state: [account.name, member],
          names: { [id]: account.name },
          about: { role: member.role },
          apply: async () => {
            await this.staff.remove(agency.id, user, id, userId, actor);
            return id;
          },
        };
      },
    );
  }

  private removePerson() {
    return change(
      "remove_client_person",
      "Remove a person from a client. Their account is erased and approvals waiting for them pass to the owner.",
      async ({ agency, user, actor }, { id, personId }) => {
        const { account, people, owner } = await this.clients.visible(agency.id, user, id);
        const person = people.find((entry) => entry.user.id === personId);
        requireChange(person && owner?.user.id !== personId);
        const { name, email } = person.user;
        return {
          state: [account.name, owner?.user.id, name, email],
          names: { [id]: account.name, [personId]: name },
          about: { person: name, email, status: person.status },
          apply: async () => {
            await this.accounts.removePerson(agency.id, user, id, personId, actor);
            return id;
          },
        };
      },
      (holds) => holds.has("clients.edit"),
    );
  }
}
