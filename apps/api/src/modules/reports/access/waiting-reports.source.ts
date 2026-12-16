import { Injectable } from "@nestjs/common";
import type { ShellCountSource, ShellViewer } from "../../shell/shell-counts";
import { reportViewerOf } from "./report-viewer";
import { WaitingReportsRepository } from "./waiting-reports.repository";

/** The Activity Reports badge: the person's own unfinished reports, and those waiting for their review. */
@Injectable()
export class WaitingReportsSource implements ShellCountSource {
  readonly key = "activityReports";

  constructor(private readonly waiting: WaitingReportsRepository) {}

  async count({ agencyId, user, holds }: ShellViewer): Promise<number | undefined> {
    if (user.kind !== "staff") return undefined;
    const viewer = reportViewerOf(user, holds);
    const { mine, toReview } = await this.waiting.countFor(agencyId, viewer);
    return mine + toReview;
  }
}
