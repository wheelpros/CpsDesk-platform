import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { StaffEmail } from "./email/staff-email.service";
import { StaffInvitations } from "./invitations/staff-invitations.service";
import type { StaffRow } from "./staff-list.repository";

/** One staff member's invitation and email, as Settings changes them. */
@Injectable()
export class StaffAccountChanges {
  constructor(
    private readonly invitations: StaffInvitations,
    private readonly emails: StaffEmail,
  ) {}

  tools() {
    return [this.resend(), this.cancel(), this.changeEmail(), this.withdrawEmailChange()];
  }

  private resend() {
    return change(
      "resend_staff_invitation",
      "Email a new link to a staff member whose invitation is waiting or has expired. The earlier link stops working.",
      async ({ agency, user, actor }, { id }) => {
        const person = await this.invitations.prepareResend(agency.id, user.id, id);
        requireChange(hasNotJoined(person));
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
    );
  }

  private cancel() {
    return change(
      "cancel_staff_invitation",
      "Take back an invitation nobody has used. The link stops working and the account is removed. Someone who already has work here is deactivated with set_staff_active instead.",
      async ({ agency, user, actor }, { id }) => {
        const person = await this.invitations.prepareCancel(agency.id, user.id, id);
        return {
          state: person,
          names: { [id]: person.name },
          about: { email: person.email },
          apply: async () => {
            await this.invitations.cancel(agency.id, user.id, id, actor);
            return id;
          },
        };
      },
    );
  }

  private changeEmail() {
    return change(
      "change_staff_email",
      "Correct a staff member's sign-in email. Someone who hasn't joined gets their invitation at the new address. Someone who has keeps the old one until they confirm the new one from a link sent to it.",
      async ({ agency, user, actor }, { id, email }) => {
        const { row: person } = await this.emails.prepareChange(agency.id, user.id, id, email);
        requireChange(email !== person.email.toLowerCase());
        return {
          state: person,
          names: { [id]: person.name },
          about: emailsOf(person),
          apply: async () => (await this.emails.change(agency, user, id, email, actor)).id,
        };
      },
    );
  }

  private withdrawEmailChange() {
    return change(
      "withdraw_staff_email_change",
      "Take back a change of a staff member's email that they haven't confirmed yet. They keep the email they have.",
      async ({ agency, user, actor }, { id }) => {
        const { row: person } = await this.emails.prepareCancel(agency.id, user.id, id);
        requireChange(person.pendingEmail);
        return {
          state: person,
          names: { [id]: person.name },
          about: emailsOf(person),
          apply: async () => (await this.emails.cancel(agency.id, user.id, id, actor)).id,
        };
      },
    );
  }
}

const hasNotJoined = ({ status }: StaffRow) => status === "invited" || status === "expired";

const emailsOf = ({ email, pendingEmail }: StaffRow) => ({
  email,
  ...(pendingEmail && { waitingForConfirmation: pendingEmail }),
});
