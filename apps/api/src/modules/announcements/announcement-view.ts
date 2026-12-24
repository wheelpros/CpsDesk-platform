import type { Announcement, ManagedAnnouncement } from "@cpsdesk/contracts";
import type { AnnouncementRow } from "./announcements.repository";

/** Pictures are cached by address, so an edit gives the picture a new one. */
function imageUrlOf(row: AnnouncementRow): string | null {
  if (!row.imageKey) return null;
  const version = row.editedAt ? `?v=${row.editedAt.getTime()}` : "";
  return `/api/announcements/${row.id}/image${version}`;
}

export function toAnnouncement(row: AnnouncementRow): Announcement {
  return {
    id: row.id,
    audience: row.audience,
    title: row.title,
    body: row.body,
    eventDate: row.eventDate,
    imageUrl: imageUrlOf(row),
    sentBy: row.sentByName,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
  };
}

export const toManaged = (row: AnnouncementRow): ManagedAnnouncement => ({
  ...toAnnouncement(row),
  recipients: row.recipientCount,
  emailed: row.emailed,
  version: row.version,
});
