import { Injectable } from "@nestjs/common";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { PhaseNoticeRepository } from "./phase-notice.repository";

/** Tells the client a phase is ready to view, and staff that they joined a project. */
@Injectable()
export class ProjectNotifier {
  constructor(
    private readonly phases: PhaseNoticeRepository,
    private readonly notifications: NotificationRecorder,
  ) {}

  async phaseLive(agencyId: string, phaseId: string): Promise<void> {
    const found = await this.phases.of(agencyId, phaseId);
    if (!found) return;
    await this.notifications.notify(agencyId, {
      type: "projects.phase_published",
      targetId: phaseId,
      params: { project: found.project, phase: found.phase, projectId: found.projectId },
      recipientIds: [found.clientOwnerId],
    });
  }

  /** Notices about a deleted phase or project stay, but stop linking to it. */
  phaseGone(agencyId: string, phaseId: string): Promise<void> {
    return this.notifications.targetGone(agencyId, "projects.phase_published", phaseId);
  }

  projectGone(agencyId: string, projectId: string): Promise<void> {
    return this.notifications.targetGone(agencyId, "projects.added_to_team", projectId);
  }

  async membersAdded(
    agencyId: string,
    project: { id: string; title: string },
    userIds: readonly string[],
    actorUserId: string,
  ): Promise<void> {
    if (userIds.length === 0) return;
    await this.notifications.notify(agencyId, {
      type: "projects.added_to_team",
      targetId: project.id,
      params: { project: project.title },
      recipientIds: userIds,
      actorUserId,
    });
  }
}
