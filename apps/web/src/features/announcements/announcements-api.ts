import {
  announcementRecipientOptionsSchema,
  announcementSchema,
  managedAnnouncementDetailSchema,
  openedAnnouncementSchema,
  announcementSentSchema,
  managedAnnouncementSchema,
  sentAnnouncementsPageSchema,
  type Announcement,
  type AnnouncementAudience,
  type AnnouncementRecipientOptions,
  type AnnouncementSent,
  type EditAnnouncement,
  type ManagedAnnouncement,
  type ManagedAnnouncementDetail,
  type OpenedAnnouncement,
  type SendAnnouncement,
  type SentAnnouncementsPage,
} from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const SENT = "/announcements/sent";

function putImage(file: File): RequestInit {
  const body = new FormData();
  body.append("image", file);
  return { method: "PUT", body };
}

export const announcementsApi = {
  recipients: (audience: AnnouncementAudience): Promise<AnnouncementRecipientOptions> =>
    request(announcementRecipientOptionsSchema, `/announcements/recipients?audience=${audience}`),
  send: (input: SendAnnouncement): Promise<AnnouncementSent> =>
    request(announcementSentSchema, "/announcements", send("POST", input)),
  attachImage: (id: string, file: File): Promise<Announcement> =>
    request(announcementSchema, `/announcements/${id}/image`, putImage(file)),
  one: (id: string): Promise<OpenedAnnouncement> =>
    request(openedAnnouncementSchema, `/announcements/${id}`),
  sent: (page: number): Promise<SentAnnouncementsPage> =>
    request(sentAnnouncementsPageSchema, `${SENT}?page=${page}`),
  managed: (id: string): Promise<ManagedAnnouncementDetail> =>
    request(managedAnnouncementDetailSchema, `${SENT}/${id}`),
  edit: (id: string, input: EditAnnouncement): Promise<ManagedAnnouncement> =>
    request(managedAnnouncementSchema, `${SENT}/${id}`, send("PATCH", input)),
  replaceImage: (id: string, file: File): Promise<ManagedAnnouncement> =>
    request(managedAnnouncementSchema, `${SENT}/${id}/image`, putImage(file)),
  removeImage: (id: string): Promise<ManagedAnnouncement> =>
    request(managedAnnouncementSchema, `${SENT}/${id}/image`, send("DELETE")),
  delete: (id: string) =>
    request(z.undefined(), `${SENT}/${id}`, send("DELETE", { confirm: "DELETE" })),
};

export const ANNOUNCEMENTS = ["announcements"] as const;

export const announcementRecipientsQuery = (audience: AnnouncementAudience) =>
  queryOptions({
    queryKey: [...ANNOUNCEMENTS, "recipients", audience],
    queryFn: () => announcementsApi.recipients(audience),
    staleTime: 60_000,
  });

export const announcementQuery = (id: string) =>
  queryOptions({
    queryKey: [...ANNOUNCEMENTS, "one", id],
    queryFn: () => announcementsApi.one(id),
  });

/** With who has it, for whoever may manage it. */
export const managedAnnouncementQuery = (id: string) =>
  queryOptions({
    queryKey: [...ANNOUNCEMENTS, "managed", id],
    queryFn: () => announcementsApi.managed(id),
  });

export const sentAnnouncementsQuery = (page: number) =>
  queryOptions({
    queryKey: [...ANNOUNCEMENTS, "sent", page],
    queryFn: () => announcementsApi.sent(page),
    placeholderData: keepPreviousData,
  });
