import type {
  AnnouncementRecipientOption,
  AnnouncementRecipients,
  ManagedAnnouncementDetail,
} from "@cpsdesk/contracts";
import type { ChosenPeople } from "../../compose/who-gets-it";

type Sent = Pick<ManagedAnnouncementDetail, "everyone" | "people" | "addable">;

export interface PeopleChanges {
  added: AnnouncementRecipientOption[];
  removed: AnnouncementRecipientOption[];
}

export const peopleOf = (sent: Sent): ChosenPeople => ({
  everyone: sent.everyone,
  recipientIds: sent.people.map((person) => person.id),
});

/** Who gains and who loses it. Leaving "Everyone" as it was adds nobody who joined since. */
export function peopleChanges(sent: Sent, draft: ChosenPeople): PeopleChanges {
  if (draft.everyone) return { added: sent.everyone ? [] : sent.addable, removed: [] };
  const chosen = new Set(draft.recipientIds);
  return {
    added: sent.addable.filter((person) => chosen.has(person.id)),
    removed: sent.people.filter((person) => !chosen.has(person.id)),
  };
}

/** An old announcement can have nobody left on its list, and its text can still be corrected. */
export const hasNobody = (sent: Sent, draft: ChosenPeople) =>
  !draft.everyone && draft.recipientIds.length === 0 && sent.people.length > 0;

/** What to save, or nothing when the same people keep it. */
export function toRecipients(sent: Sent, draft: ChosenPeople): AnnouncementRecipients | undefined {
  const { added, removed } = peopleChanges(sent, draft);
  const widens = draft.everyone && !sent.everyone;
  if (!widens && added.length === 0 && removed.length === 0) return undefined;
  return { everyone: draft.everyone, recipientIds: draft.everyone ? [] : draft.recipientIds };
}
