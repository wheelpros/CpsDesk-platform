import { Injectable } from "@nestjs/common";
import type { Meeting } from "@cpsdesk/contracts";
import { change, requireChange } from "../../mcp/changes/change";
import { ClientMeetingsService } from "./client-meetings.service";

const TITLES = {
  withdraw: "Take back a meeting request your agency hasn't answered yet.",
  cancel: "Cancel a meeting of your company.",
} as const;

const facts = ({ host, startsAt }: Meeting) => ({ host: host?.name ?? null, startsAt });

@Injectable()
export class ClientMeetingChanges {
  constructor(private readonly meetings: ClientMeetingsService) {}

  tools() {
    return [
      this.edit(),
      this.callOff("withdraw_my_meeting_request", "withdraw"),
      this.callOff("cancel_my_meeting", "cancel"),
    ];
  }

  private edit() {
    return change(
      "update_my_meeting_request",
      "Change the topic or notes of a meeting request your agency hasn't answered yet.",
      async ({ agency, user, actor }, { id, ...input }) => {
        const meeting = await this.meetings.read(agency.id, user, id);
        requireChange(Object.keys(input).length && meeting.actions.includes("edit"));
        const { topic, notes, version } = meeting;
        return {
          state: version,
          names: { [id]: topic },
          about: { topic, notes },
          apply: async () => {
            const request = { topic, notes, ...input, version };
            return (await this.meetings.edit(agency, user, id, request, actor)).id;
          },
        };
      },
    );
  }

  private callOff(
    name: "withdraw_my_meeting_request" | "cancel_my_meeting",
    how: "withdraw" | "cancel",
  ) {
    return change(name, TITLES[how], async ({ agency, user, actor }, { id, reason }) => {
      const meeting = await this.meetings.read(agency.id, user, id);
      requireChange(meeting.actions.includes(how));
      const { topic, version } = meeting;
      return {
        state: version,
        names: { [id]: topic },
        about: facts(meeting),
        apply: async () =>
          (await this.meetings[how](agency, user, id, { reason, version }, actor)).id,
      };
    });
  }
}
