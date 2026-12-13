import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { ShellCountSource } from "../../shell/shell-counts";
import { ReportViewerService } from "./report-viewer";
import { WaitingReportsRepository } from "./waiting-reports.repository";

/** The Activity Reports badge: the person's own unfinished reports, and those waiting for their review. */
@Injectable()
export class WaitingReportsSource implements ShellCountSource {
  readonly key = "activityReports";

  constructor(
    private readonly viewers: ReportViewerService,
    private readonly waiting: WaitingReportsRepository,
  ) {}

  async count(agencyId: string, user: UserRow): Promise<number | undefined> {
    if (user.kind !== "staff") return undefined;
    const viewer = await this.viewers.describe(agencyId, user);
    const { mine, toReview } = await this.waiting.countFor(agencyId, viewer);
    return mine + toReview;
  }
}
