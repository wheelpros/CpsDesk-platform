import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import { WaitingReportsRepository } from "./waiting-reports.repository";

/** A staff member on Activity Reports, with the permissions they hold right now. */
export interface ReportViewer {
  id: string;
  name: string;
  isDirector: boolean;
  holds: ReadonlySet<Permission>;
}

export const reportViewerOf = (
  user: Pick<UserRow, "id" | "name" | "role">,
  holds: ReadonlySet<Permission>,
): ReportViewer => ({ id: user.id, name: user.name, isDirector: user.role === "director", holds });

/**
 * Who is asking, decided once per request. Someone whose page is switched off
 * still gets in while a report waits for them, as their menu shows it.
 */
@Injectable()
export class ReportViewerService {
  constructor(
    private readonly permissions: PermissionService,
    private readonly waiting: WaitingReportsRepository,
  ) {}

  async of(agencyId: string, user: UserRow): Promise<ReportViewer> {
    if (user.kind !== "staff") throw new ForbiddenException("You can't do that");
    const viewer = await this.describe(agencyId, user);
    if (viewer.holds.has("pages.daily_reports")) return viewer;
    const waiting = await this.waiting.countFor(agencyId, viewer);
    if (waiting.mine + waiting.toReview > 0) return viewer;
    throw new ForbiddenException("You don't have permission to do that");
  }

  /** The viewer without the page check, for the menu count that opens the page. */
  async describe(agencyId: string, user: UserRow): Promise<ReportViewer> {
    return reportViewerOf(user, new Set(await this.permissions.held(agencyId, user)));
  }
}
