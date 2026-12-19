import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../changes/change";
import { ClientMeetingsService } from "../../meetings/client/client-meetings.service";
import { ClientOpenTimesService } from "../../meetings/client/client-open-times.service";
import { PublicBookingService } from "../../meetings/booking/public-booking.service";
import { ClientTeamService } from "../../clients/team/client-team.service";
import { MyFormsService } from "../../forms/answer/my-forms.service";
import { checkAnswers } from "../../forms/form-rules";
import { MessagingViewerService } from "../../messages/access/messaging-viewer";
import { ChatsService } from "../../messages/chats/chats.service";
import { ThreadService } from "../../messages/thread/thread.service";
import { MessageWritesService } from "../../messages/thread/message-writes.service";
import { canWrite } from "../../messages/access/chat-rules";
import { NotificationsService } from "../../notifications/inbox/notifications.service";

@Injectable()
export class ClientChanges {
  constructor(
    private readonly meetings: ClientMeetingsService,
    private readonly times: ClientOpenTimesService,
    private readonly bookings: PublicBookingService,
    private readonly team: ClientTeamService,
    private readonly forms: MyFormsService,
    private readonly chats: ChatsService,
    private readonly viewers: MessagingViewerService,
    private readonly thread: ThreadService,
    private readonly messages: MessageWritesService,
    private readonly notifications: NotificationsService,
  ) {}
  tools() {
    return [
      ...this.teamChanges(),
      ...this.communications(),
      change(
        "request_meeting",
        "Request a meeting with your agency at an open time.",
        async ({ agency, user, actor }, input) => {
          requireChange(user.clientAccountId);
          await this.times.check(
            agency.id,
            user.clientAccountId,
            input.startsAt,
            input.durationMinutes,
          );
          return {
            state: user.clientAccountId,
            about: { agency: agency.name },
            apply: async () => (await this.meetings.request(agency, user, input, actor)).id,
          };
        },
      ),
      change(
        "respond_to_my_meeting",
        "Answer a meeting proposed to your company.",
        async ({ agency, user, actor }, { id, ...input }) => {
          const meeting = await this.meetings.read(agency.id, user, id);
          requireChange(meeting.actions.includes(input.answer));
          return {
            state: meeting.version,
            names: { [id]: meeting.topic },
            about: {
              host: meeting.host?.name ?? null,
              startsAt: meeting.startsAt,
              endsAt: meeting.endsAt,
            },
            apply: async () =>
              (
                await this.meetings.answer(
                  agency,
                  user,
                  id,
                  { ...input, version: meeting.version, force: false },
                  actor,
                )
              ).id,
          };
        },
      ),
      change(
        "pick_meeting_time",
        "Book an available time for a request addressed to you.",
        async ({ agency, user, actor }, { id, ...input }) => {
          requireChange(user.clientAccountId);
          return this.bookings.planPick(agency, user.clientAccountId, user.id, id, input, actor);
        },
      ),
      change(
        "submit_my_form",
        "Submit your company's answers once. This clears everyone's drafts and unused uploads for this form.",
        async ({ agency, user, actor }, { id, ...input }) => {
          const form = await this.forms.forConnection(agency.id, user, id);
          requireChange(form.status === "waiting" && form.version === input.version);
          const questions = form.sections.flatMap((section) => section.questions);
          const checked = checkAnswers(questions, input.answers);
          requireChange(!("problem" in checked));
          const names: Record<string, string> = { [id]: form.title };
          for (const question of questions) names[question.id] = question.prompt;
          for (const { fileId, questionId } of checked.files) {
            const upload = form.uploads.find(
              (file) => file.id === fileId && file.questionId === questionId,
            );
            requireChange(upload);
            names[fileId] = upload.name;
          }
          return {
            state: [form.version, form.sections, form.draft, form.uploads],
            names,
            apply: async () => {
              await this.forms.submit(agency, user, id, input, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
  private communications() {
    return [
      change(
        "send_my_message",
        "Send text to your agency by chat id or contact recipientId.",
        async ({ agency, user, key }, { id, recipientId, body }) => {
          const send = async (chatId: string) =>
            (
              await this.messages.send(agency.id, user, chatId, {
                body,
                link: null,
                replyToId: null,
                clientRef: key,
              })
            ).id;
          if (id) {
            const viewer = await this.viewers.of(agency.id, user);
            const { chat, parties } = await this.chats.visible(agency.id, viewer, id);
            requireChange(
              viewer.kind === "client" && chat.kind === "client" && canWrite(parties, viewer),
            );
            return {
              state: [chat.lastSeq, parties.staff.id],
              names: { [id]: parties.staff.name },
              apply: () => send(id),
            };
          }
          requireChange(recipientId);
          const contact = (await this.chats.contactList(agency.id, user)).items.find(
            (c) => c.userId === recipientId,
          );
          requireChange(contact);
          return {
            state: [contact.role, contact.chatId],
            names: { [recipientId]: contact.name },
            apply: async () =>
              send(
                (await this.chats.open(agency.id, user, { kind: "person", userId: recipientId }))
                  .id,
              ),
          };
        },
      ),
      change(
        "mark_my_messages_read",
        "Mark your chat read through message seq immediately.",
        async ({ agency, user }, { id, seq }) => {
          const viewer = await this.viewers.of(agency.id, user);
          const { chat } = await this.chats.visible(agency.id, viewer, id);
          requireChange(viewer.kind === "client" && chat.kind === "client" && seq <= chat.lastSeq);
          return {
            state: null,
            apply: async () => {
              await this.thread.mark(agency.id, user, id, { seq, read: true });
              return id;
            },
          };
        },
      ),
      change(
        "mark_my_notifications_read",
        "Mark your own notice by id or all with all=true and optional category read immediately.",
        async ({ agency, user }, { id, category }) => ({
          state: null,
          apply: async () => {
            if (id) await this.notifications.setRead(agency.id, user, id, true);
            else await this.notifications.readAll(agency.id, user, { category });
            return id;
          },
        }),
      ),
    ];
  }
  private teamChanges() {
    return [
      change(
        "invite_teammate",
        "Email a teammate an invitation to join your company.",
        async ({ agency, user, actor }, input) => {
          const team = await this.team.team(agency.id, user);
          requireChange(
            team.seatsUsed < team.seatLimit &&
              ![...team.people, ...team.invites].some(
                (p) => p.email.toLowerCase() === input.email.toLowerCase(),
              ),
          );
          return {
            state: team.seatsUsed,
            apply: async () => {
              const updated = await this.team.invite(agency, user, input, actor);
              return updated.invites.find(
                (i) => i.email.toLowerCase() === input.email.toLowerCase(),
              )?.id;
            },
          };
        },
      ),
      ...(["resend_team_invite", "revoke_team_invite"] as const).map((name) =>
        change(
          name,
          name === "resend_team_invite"
            ? "Resend the email invitation and replace the previous link."
            : "Revoke this company invitation.",
          async ({ agency, user, actor }, { id }) => {
            const team = await this.team.team(agency.id, user);
            const invite = team.invites.find((i) => i.id === id);
            requireChange(invite);
            return {
              state: invite,
              names: { [id]: invite.email },
              apply: async () => {
                if (name === "resend_team_invite") await this.team.resend(agency, user, id, actor);
                else await this.team.revoke(agency.id, user, id, actor);
                return id;
              },
            };
          },
        ),
      ),
      change(
        "remove_teammate",
        "Remove this teammate and end their company access.",
        async ({ agency, user, actor }, { id }) => {
          const team = await this.team.team(agency.id, user);
          const person = team.people.find((p) => p.id === id);
          requireChange(person && !person.isOwner && !person.isYou);
          return {
            state: person.joinedAt,
            names: { [id]: person.name },
            about: { email: person.email },
            apply: async () => {
              await this.team.remove(agency.id, user, id, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
