import { Injectable } from "@nestjs/common";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { ApprovalRecipientsRepository } from "./approval-recipients.repository";

/** Tells the client's owner that a post of theirs is live. */
@Injectable()
export class PublishedNotifier {
  constructor(
    private readonly people: ApprovalRecipientsRepository,
    private readonly notifications: NotificationRecorder,
  ) {}

  async published(agencyId: string, postId: string): Promise<void> {
    const found = await this.people.of(agencyId, postId);
    if (!found) return;
    await this.notifications.notify(agencyId, {
      type: "content.published",
      targetId: postId,
      params: { title: found.title },
      recipientIds: [found.clientOwnerId],
    });
  }
}
