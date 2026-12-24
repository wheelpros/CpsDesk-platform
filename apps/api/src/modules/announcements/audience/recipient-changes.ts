import { Injectable } from "@nestjs/common";
import type { AnnouncementRecipients } from "@cpsdesk/contracts";
import { recipientUnavailable } from "../announcement-errors";
import type { AnnouncementRow } from "../announcements.repository";
import {
  AnnouncementAudienceRepository,
  type AudienceMember,
  type ListedRecipient,
} from "./announcement-audience.repository";

export interface RecipientChange {
  everyone: boolean;
  added: AudienceMember[];
  removed: ListedRecipient[];
}

/** Works out who gains and who loses a sent announcement when its people are edited. */
@Injectable()
export class RecipientChanges {
  constructor(private readonly audience: AnnouncementAudienceRepository) {}

  /**
   * Only someone on the stored list can be removed, so people missing from an
   * incomplete one keep their copy. Choosing everyone again adds nobody who
   * joined since.
   */
  async plan(
    agencyId: string,
    row: AnnouncementRow,
    wanted: AnnouncementRecipients | undefined,
  ): Promise<RecipientChange> {
    const unchanged = { everyone: row.everyone, added: [], removed: [] };
    if (!wanted || (wanted.everyone && row.everyone)) return unchanged;
    const listed = await this.audience.listed(agencyId, row);
    if (wanted.everyone) return this.toEveryone(agencyId, row, listed);

    const wantedIds = new Set(wanted.recipientIds);
    const removed = listed.filter((person) => !wantedIds.has(person.id));
    for (const person of listed) wantedIds.delete(person.id);
    const added = await this.newcomers(agencyId, row, [...wantedIds]);
    if (!added.length && !removed.length) return unchanged;
    return { everyone: false, added, removed };
  }

  private async toEveryone(agencyId: string, row: AnnouncementRow, listed: ListedRecipient[]) {
    const have = new Set(listed.map((person) => person.id));
    const all = await this.audience.members(agencyId, audienceOf(row));
    return { everyone: true, added: all.filter((member) => !have.has(member.id)), removed: [] };
  }

  /** Someone outside the agency, the audience or its active people is refused, not skipped. */
  private async newcomers(agencyId: string, row: AnnouncementRow, ids: string[]) {
    if (ids.length === 0) return [];
    const added = await this.audience.members(agencyId, audienceOf(row), ids);
    if (added.length !== ids.length) throw recipientUnavailable();
    return added;
  }
}

export const audienceOf = (row: AnnouncementRow) => ({
  audience: row.audience,
  senderId: row.sentByUserId,
});
