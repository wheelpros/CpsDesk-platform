import { Injectable } from "@nestjs/common";
import { change, type ChangeContext } from "../../mcp/changes/change";
import type { AnnouncementManager } from "../announcement-manager";
import { SentAnnouncementsService } from "./sent-announcements.service";

/** Through a connected app, a Director reaches others' announcements only if they approved it as one. */
const managerIn = ({ user, principal }: ChangeContext): AnnouncementManager => ({
  id: user.id,
  director: user.role === "director" && !!principal.directorFor?.("announcements:write"),
});

@Injectable()
export class SentAnnouncementsChanges {
  constructor(private readonly sent: SentAnnouncementsService) {}

  tools() {
    return [
      change(
        "edit_announcement",
        "Replace the title, message and event date of a sent announcement. Nobody is alerted again, and emails already sent stay as they were. The picture and recipients stay.",
        async (context, { id, ...input }) => {
          const viewer = managerIn(context);
          const { agency, actor } = context;
          const current = await this.sent.one(agency.id, viewer, id);
          return {
            state: current,
            names: { [id]: current.title },
            apply: async () => (await this.sent.edit(agency.id, viewer, id, input, actor)).id,
          };
        },
      ),
      change(
        "delete_announcement",
        "Permanently delete a sent announcement, its picture and every recipient's notification. Emails and phone alerts already sent can't be recalled.",
        async (context, { id }) => {
          const viewer = managerIn(context);
          const { agency, actor } = context;
          const current = await this.sent.one(agency.id, viewer, id);
          const { audience, recipients, sentBy, createdAt } = current;
          return {
            state: current,
            names: { [id]: current.title },
            about: { audience, recipients, sentBy, createdAt },
            apply: async () => {
              await this.sent.delete(agency.id, viewer, id, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
