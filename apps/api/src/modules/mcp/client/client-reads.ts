import { Injectable, NotFoundException } from "@nestjs/common";
import {
  accountOverview,
  accountMeeting,
  accountCalendarInput,
  accountCalendar,
  bookingsInput,
  accountBookings,
  accountForm,
  accountContent,
  accountTeam,
  accountProject,
  accountMessagesInput,
  accountMessages,
  readRecord,
  pageInput,
  workInput,
  projectListQuerySchema,
  clientProjectPageSchema,
  myFormsQuerySchema,
  myFormPageSchema,
  contentListQuerySchema,
  notificationSchema,
  notificationPageSchema,
  notificationsQuerySchema,
  announcementSchema,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { pageOfItems } from "../../../core/http/paging";
import { ClientMeetingsService } from "../../meetings/client/client-meetings.service";
import { ClientOpenTimesService } from "../../meetings/client/client-open-times.service";
import { PublicBookingService } from "../../meetings/booking/public-booking.service";
import { ClientCalendarService } from "../../dashboard/client-calendar/client-calendar.service";
import { ClientTeamService } from "../../clients/team/client-team.service";
import { ProjectsService } from "../../projects/projects.service";
import { PostsService } from "../../content/posts/posts.service";
import { MyFormsService } from "../../forms/answer/my-forms.service";
import { ChatsService } from "../../messages/chats/chats.service";
import { ThreadService } from "../../messages/thread/thread.service";
import { MessagingViewerService } from "../../messages/access/messaging-viewer";
import { NotificationsService } from "../../notifications/inbox/notifications.service";
import { AnnouncementsService } from "../../announcements/announcements.service";
import { ConfirmationRepository } from "../changes/confirmation.repository";
import type { StaffPrincipal } from "../access/principal";
import { readTool } from "../registry/read-tool";

const page = pageInput.shape.page;
@Injectable()
export class AccountReads {
  constructor(
    private readonly people: ConfirmationRepository,
    private readonly meetings: ClientMeetingsService,
    private readonly times: ClientOpenTimesService,
    private readonly bookings: PublicBookingService,
    private readonly calendar: ClientCalendarService,
    private readonly team: ClientTeamService,
    private readonly projects: ProjectsService,
    private readonly posts: PostsService,
    private readonly forms: MyFormsService,
    private readonly chats: ChatsService,
    private readonly thread: ThreadService,
    private readonly viewers: MessagingViewerService,
    private readonly notifications: NotificationsService,
    private readonly announcements: AnnouncementsService,
  ) {}

  private async client(p: StaffPrincipal) {
    if (!p.clientAccountId) throw new NotFoundException();
    const user = await this.people.person(p.agencyId, p.userId, p.clientAccountId);
    if (!user?.clientAccountId) throw new NotFoundException();
    return { ...user, clientAccountId: user.clientAccountId };
  }

  tools() {
    return [
      readTool(
        "my_overview",
        "Counts of company projects, forms and meetings.",
        workInput,
        accountOverview,
        async (p) => {
          const user = await this.client(p);
          const [projects, forms, meetings] = await Promise.all([
            this.projects.page(p.agencyId, user, { page: 1 }),
            this.forms.page(p.agencyId, user, { page: 1 }),
            this.meetings.upcoming(p.agencyId, user),
          ]);
          return { projects: projects.stats, forms: forms.counts, meetings: meetings.counts };
        },
      ),
      readTool(
        "my_calendar",
        "Project milestones and meetings for up to 42 days. Include duration in minutes for open times.",
        accountCalendarInput,
        accountCalendar,
        async (p, q) => {
          const user = await this.client(p);
          const [calendar, meetings] = await Promise.all([
            this.calendar.between(p.agencyId, user, q),
            this.meetings.between(p.agencyId, user, q),
          ]);
          const times = q.duration
            ? await this.times.of(
                p.agencyId,
                user.clientAccountId,
                { ...q, duration: q.duration },
                q.zone ?? p.timeZone,
              )
            : undefined;
          return {
            milestones: pageOfItems(calendar.items, q.page),
            meetings: pageOfItems(meetings.items, q.page),
            openTimes: times
              ? { ...pageOfItems(times.slots, q.page), timeZone: times.timeZone }
              : undefined,
          };
        },
      ),
      readTool(
        "list_my_booking_requests",
        "List invitations addressed to you. Supply an id for that request's available times and slotPage for more.",
        bookingsInput,
        accountBookings,
        async (p, q) =>
          this.bookings.inbox(
            { id: p.agencyId, timeZone: p.timeZone },
            (await this.client(p)).clientAccountId,
            p.userId,
            q.page,
            q.slotPage,
            q.id,
          ),
      ),
      readTool(
        "get_my_meeting",
        "Read one of your company's meetings.",
        readRecord,
        accountMeeting,
        async (p, q) => this.meetings.read(p.agencyId, await this.client(p), q.id),
      ),
      readTool(
        "my_forms",
        "List company forms and their answer status.",
        myFormsQuerySchema.extend({ page }).strict(),
        myFormPageSchema,
        async (p, q) => this.forms.page(p.agencyId, await this.client(p), q),
      ),
      readTool(
        "get_my_form",
        "Read form questions, your draft and submitted text answers.",
        readRecord,
        accountForm,
        async (p, q) => this.forms.forConnection(p.agencyId, await this.client(p), q.id),
      ),
      readTool(
        "my_content",
        "List posts available to your company.",
        contentListQuerySchema
          .omit({ client: true })
          .extend({ page, sort: contentListQuerySchema.shape.sort.optional() })
          .strict(),
        accountContent,
        async (p, q) => {
          const result = await this.posts.page(p.agencyId, await this.client(p), {
            ...q,
            sort: q.sort ?? "newest",
          });
          const { items, total, page, pageSize } = result;
          return { items, total, page, pageSize };
        },
      ),
      readTool(
        "my_projects",
        "List your company's projects and their progress.",
        projectListQuerySchema.omit({ client: true }).extend({ page }).strict(),
        clientProjectPageSchema,
        async (p, q) => this.projects.page(p.agencyId, await this.client(p), q),
      ),
      readTool(
        "get_my_project",
        "Read a project belonging to your company.",
        readRecord,
        accountProject,
        async (p, q) => this.projects.get(p.agencyId, await this.client(p), q.id),
      ),
      readTool(
        "my_team",
        "List company members and pending invitations.",
        workInput,
        accountTeam,
        async (p) => this.team.team(p.agencyId, await this.client(p)),
      ),
      readTool(
        "my_messages",
        "List chats and contacts, or supply a chat id and optional before sequence to read a thread. Leaves read marks unchanged.",
        accountMessagesInput,
        accountMessages,
        async (p, q) => {
          const user = await this.client(p);
          if (q.id !== undefined)
            return {
              thread: await this.thread.history(
                p.agencyId,
                await this.viewers.of(p.agencyId, user),
                "client",
                q.id,
                q.before,
              ),
            };
          const [chats, contacts] = await Promise.all([
            this.chats.list(p.agencyId, user),
            this.chats.contactList(p.agencyId, user),
          ]);
          return {
            chats: pageOfItems(chats.items, q.page),
            contacts: pageOfItems(contacts.items, q.page),
          };
        },
      ),
      readTool(
        "my_notifications",
        "List your own notices without marking them read.",
        notificationsQuerySchema
          .extend({ page, status: z.enum(["all", "unread"]).default("all") })
          .strict(),
        notificationPageSchema.extend({
          items: z.array(notificationSchema.omit({ params: true })),
        }),
        async (p, q) => this.notifications.page(p.agencyId, await this.client(p), q),
      ),
      readTool(
        "get_my_announcement",
        "Read an announcement sent to you.",
        readRecord,
        announcementSchema.omit({ imageUrl: true }),
        async (p, q) => this.announcements.one(p.agencyId, await this.client(p), q.id),
      ),
    ];
  }
}
