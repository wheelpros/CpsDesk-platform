import {
  announcementRecipientOptionsSchema,
  announcementSchema,
  announcementSentSchema,
  type Announcement,
  type AnnouncementAudience,
  type AnnouncementRecipientOptions,
  type AnnouncementSent,
  type SendAnnouncement,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

export const announcementsApi = {
  recipients: (audience: AnnouncementAudience): Promise<AnnouncementRecipientOptions> =>
    request(announcementRecipientOptionsSchema, `/announcements/recipients?audience=${audience}`),
  send: (input: SendAnnouncement): Promise<AnnouncementSent> =>
    request(announcementSentSchema, "/announcements", send("POST", input)),
  attachImage: (id: string, file: File): Promise<Announcement> => {
    const body = new FormData();
    body.append("image", file);
    return request(announcementSchema, `/announcements/${id}/image`, { method: "PUT", body });
  },
  one: (id: string): Promise<Announcement> => request(announcementSchema, `/announcements/${id}`),
};

export const announcementRecipientsQuery = (audience: AnnouncementAudience) =>
  queryOptions({
    queryKey: ["announcements", "recipients", audience],
    queryFn: () => announcementsApi.recipients(audience),
    staleTime: 60_000,
  });

export const announcementQuery = (id: string) =>
  queryOptions({
    queryKey: ["announcements", "one", id],
    queryFn: () => announcementsApi.one(id),
  });
