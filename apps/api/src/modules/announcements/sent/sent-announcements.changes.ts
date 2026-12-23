import { Injectable } from "@nestjs/common";
import { change, type ChangeContext } from "../../mcp/changes/change";
import type { RecordFacts } from "../../mcp/changes/record-names";
import type { AnnouncementManager } from "../announcement-manager";
import type { RecipientChange } from "../audience/recipient-changes";
import { SentAnnouncementsService } from "./sent-announcements.service";

/** Through a connected app, a Director reaches others' announcements only if they approved it as one. */
const managerIn = ({ user, principal }: ChangeContext): AnnouncementManager => ({
  id: user.id,
  director: user.role === "director" && !!principal.directorFor?.("announcements:write"),
});

/** Everyone is counted; a long list names the first of them, to keep the summary readable. */
const NAMED_PEOPLE = 50;

function peopleFacts({ added, removed }: RecipientChange): RecordFacts {
  const named = (people: { name: string }[]) =>
    people.slice(0, NAMED_PEOPLE).map((person) => person.name);
  return {
    peopleAdded: added.length,
    ...(added.length > 0 && { addedAndAlertedNow: named(added) }),
    peopleRemoved: removed.length,
    ...(removed.length > 0 && { removed: named(removed) }),
  };
}

@Injectable()
export class SentAnnouncementsChanges {
  constructor(private readonly sent: SentAnnouncementsService) {}

  tools() {
    return [
      change(
        "edit_announcement",
        "Replace the title, message and event date of a sent announcement. The picture stays. Recipients stay unless you give the full new list: people added are alerted now, by email too if it was emailed, and people left out lose it. Nobody else is alerted again, and emails already sent stay as they were. Recipient IDs are staff or company IDs.",
        async (context, { id, ...input }) => {
          const viewer = managerIn(context);
          const { agency, actor } = context;
          const current = await this.sent.one(agency.id, viewer, id);
          const people = await this.sent.previewPeople(agency.id, viewer, id, input.recipients);
          const edit = { ...input, version: current.version };
          return {
            state: { current, addedIds: people.added.map((member) => member.id).sort() },
            names: { [id]: current.title },
            ...(input.recipients && { about: peopleFacts(people) }),
            apply: async () => (await this.sent.edit(agency, viewer, id, edit, actor)).id,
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
