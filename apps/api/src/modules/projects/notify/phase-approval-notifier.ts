import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { PhaseNoticeRepository } from "./phase-notice.repository";

/** Tells the person who was asked that a phase waits for them, and the team how the client answered. */
@Injectable()
export class PhaseApprovalNotifier {
  constructor(
    private readonly phases: PhaseNoticeRepository,
    private readonly notifications: NotificationRecorder,
  ) {}

  async asked(agencyId: string, phaseId: string, by: UserRow): Promise<void> {
    const found = await this.find(agencyId, phaseId);
    if (!found) return;
    await this.notifications.notify(agencyId, {
      type: "projects.phase_awaiting_approval",
      targetId: phaseId,
      params: found.params,
      recipientIds: [found.ask?.askedUserId ?? found.clientOwnerId],
      actorUserId: by.id,
    });
  }

  async answered(
    agencyId: string,
    phaseId: string,
    answer: "approved" | "changes_requested",
    by: UserRow,
  ): Promise<void> {
    const found = await this.find(agencyId, phaseId);
    if (!found) return;
    await this.notifications.notify(agencyId, {
      type: `projects.phase_${answer}`,
      targetId: phaseId,
      params: { ...found.params, actor: by.name },
      recipientIds: [found.ask?.askedById ?? null, found.authorId],
      actorUserId: by.id,
    });
  }

  private async find(agencyId: string, phaseId: string) {
    const found = await this.phases.of(agencyId, phaseId);
    if (!found) return null;
    const { phase, project, projectId, clientOwnerId, authorId } = found;
    const ask = await this.phases.lastAsk(agencyId, phaseId);
    return { params: { phase, project, projectId }, clientOwnerId, authorId, ask };
  }
}
