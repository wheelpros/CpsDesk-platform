import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { StaffService } from "./staff.service";

@Injectable()
export class StaffInvitationChanges {
  constructor(private readonly staff: StaffService) {}

  tools() {
    return [
      change(
        "resend_staff_invitation",
        "Email an invited staff member a new link. The earlier link stops working.",
        async ({ agency, user, actor }, { id }) => {
          const person = await this.staff.prepareResend(agency.id, user.id, id);
          requireChange(person.status === "invited");
          return {
            state: person,
            names: { [id]: person.name },
            about: { email: person.email },
            apply: async () => {
              await this.staff.resendInvitation(agency, user, id, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
