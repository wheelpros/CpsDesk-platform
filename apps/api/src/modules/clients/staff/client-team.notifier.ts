import { Injectable } from "@nestjs/common";
import type { TeamRole } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";

/** Tells staff they joined a client's team. */
@Injectable()
export class ClientTeamNotifier {
  constructor(private readonly notifications: NotificationRecorder) {}

  async joined(
    agencyId: string,
    client: { id: string; name: string },
    newcomer: { userId: string; role: TeamRole },
    by: Pick<UserRow, "id" | "name">,
  ): Promise<void> {
    const notice = { targetId: client.id, recipientIds: [newcomer.userId], actorUserId: by.id };
    if (newcomer.role === "account_manager") {
      await this.notifications.notify(agencyId, {
        ...notice,
        type: "clients.manager_assigned",
        params: { client: client.name },
      });
      return;
    }
    await this.notifications.notify(agencyId, {
      ...notice,
      type: "clients.team_added",
      params: { client: client.name, actor: by.name },
    });
  }
}
