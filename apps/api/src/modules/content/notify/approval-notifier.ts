import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { ApprovalRecipientsRepository } from "./approval-recipients.repository";

/** Tells the person who was asked that a post waits for them, and the team how the client answered. */
@Injectable()
export class ApprovalNotifier {
  constructor(
    private readonly people: ApprovalRecipientsRepository,
    private readonly notifications: NotificationRecorder,
  ) {}

  async asked(agencyId: string, postId: string, by: UserRow): Promise<void> {
    const found = await this.people.of(agencyId, postId);
    if (!found) return;
    await this.notifications.notify(agencyId, {
      type: "content.awaiting_approval",
      targetId: postId,
      params: { title: found.title },
      recipientIds: [found.askedUserId ?? found.clientOwnerId],
      actorUserId: by.id,
    });
  }

  async answered(
    agencyId: string,
    postId: string,
    answer: "approved" | "changes_requested",
    by: UserRow,
  ): Promise<void> {
    const found = await this.people.of(agencyId, postId);
    if (!found) return;
    await this.notifications.notify(agencyId, {
      type: `content.${answer}`,
      targetId: postId,
      params: { title: found.title, actor: by.name },
      recipientIds: [found.askedById, found.authorId],
      actorUserId: by.id,
    });
  }
}
