import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import type { StoredLead } from "./lead-detail.repository";
import { LeadsService } from "./leads.service";

/** Leads can share a name, so the summary also says how to reach the person. */
const contactOf = ({ email, phone, inquiry, status }: StoredLead) => ({
  email,
  phone,
  inquiry: inquiry.title,
  status,
});

@Injectable()
export class LeadChanges {
  constructor(private readonly leads: LeadsService) {}

  tools() {
    return [this.setStatus(), this.addNote(), this.makeClient()];
  }

  private setStatus() {
    return change(
      "set_lead_status",
      "Set how far along a lead is.",
      async ({ agency, user, actor }, { id, status }) => {
        const { lead } = await this.leads.workable(agency.id, user, id, { notClient: true });
        requireChange(lead.status !== status);
        return {
          state: lead.status,
          names: { [id]: lead.name },
          about: contactOf(lead),
          apply: async () => (await this.leads.setStatus(agency.id, user, id, status, actor)).id,
        };
      },
    );
  }

  private addNote() {
    return change(
      "add_lead_note",
      "Add a note to a lead for the team. Notes can't be edited or removed.",
      async ({ agency, user }, { id, body }) => {
        const { lead } = await this.leads.workable(agency.id, user, id);
        return {
          state: lead.status,
          names: { [id]: lead.name },
          about: contactOf(lead),
          apply: async () => (await this.leads.addNote(agency.id, user, id, body)).id,
        };
      },
    );
  }

  private makeClient() {
    return change(
      "make_lead_client",
      "Turn a lead into a client and email its owner a link to choose a password.",
      async ({ agency, user, actor }, { id, ...input }) => {
        const { lead } = await this.leads.prepareClient(agency.id, user, id, input);
        return {
          state: lead.status,
          names: { [id]: lead.name },
          about: contactOf(lead),
          apply: async () => (await this.leads.makeClient(agency, user, id, input, actor)).id,
        };
      },
      (holds) => holds.has("clients.approve"),
    );
  }
}
