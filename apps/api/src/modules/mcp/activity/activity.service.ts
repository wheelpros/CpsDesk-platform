import { ForbiddenException, Injectable } from "@nestjs/common";
import { activityPage, type ActivityQuery } from "@cpsdesk/contracts";
import { pageFrom } from "../../../core/http/paging";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import { appName } from "../../oauth/clients";
import { AccessCatalog } from "../../oauth/access-catalog";
import { ActivityRepository } from "./activity.repository";

@Injectable()
export class ActivityService {
  constructor(
    private readonly catalog: AccessCatalog,
    private readonly history: ActivityRepository,
    private readonly permissions: PermissionService,
  ) {}
  async page(viewer: { agencyId: string; user: UserRow }, query: ActivityQuery, personal: boolean) {
    const { agencyId, user } = viewer;
    if (
      (user.kind === "client" && (!personal || !this.catalog.clientsEnabled)) ||
      (!personal && !(await this.permissions.can(agencyId, user, "events.view")))
    )
      throw new ForbiddenException();
    return this.list(agencyId, query, personal ? user.id : undefined);
  }
  async list(agencyId: string, query: ActivityQuery, owner?: string) {
    const { rows, total } = await this.history.page(agencyId, query, owner);
    const items = rows.map(({ applicationId, createdAt, ...row }) => ({
      ...row,
      application: applicationId ? appName(applicationId) : null,
      createdAt: createdAt.toISOString(),
    }));
    return activityPage.parse(pageFrom(items, total, query.page));
  }
}
