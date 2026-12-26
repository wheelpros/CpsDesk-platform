import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { StaffInvitations } from "./invitations/staff-invitations.service";

@Injectable()
export class StaffInvitationChanges {
  constructor(private readonly invitations: StaffInvitations) {}

  tools() {
    return [
      change(
        "resend_staff_invitation",
        "Email a new link to a staff member whose invitation is waiting or has expired. The earlier link stops working.",
        async ({ agency, user, actor }, { id }) => {
          const person = await this.invitations.prepareResend(agency.id, user.id, id);
          requireChange(person.status === "invited" || person.status === "expired");
          return {
            state: person,
            names: { [id]: person.name },
            about: { email: person.email },
            apply: async () => {
              await this.invitations.resend(agency, user, id, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
