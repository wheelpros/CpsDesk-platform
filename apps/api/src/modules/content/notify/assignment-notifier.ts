import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { newcomers, type TeamAccess } from "../../notifications/record/newcomers";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";

/** Tells people they were put on a post. */
@Injectable()
export class AssignmentNotifier {
  constructor(private readonly notifications: NotificationRecorder) {}

  async assigned(
    agencyId: string,
    post: { id: string; title: string },
    team: { before: TeamAccess | null; after: TeamAccess },
    by: UserRow,
  ): Promise<void> {
    await this.notifications.notify(agencyId, {
      type: "content.assigned",
      targetId: post.id,
      params: { title: post.title, actor: by.name },
      recipientIds: newcomers(team.before, team.after),
      actorUserId: by.id,
    });
  }

  /** Every notice about a deleted post stays, but stops linking to it. */
  postGone(agencyId: string, postId: string): Promise<void> {
    return this.notifications.targetGone(agencyId, "content.assigned", postId);
  }
}
