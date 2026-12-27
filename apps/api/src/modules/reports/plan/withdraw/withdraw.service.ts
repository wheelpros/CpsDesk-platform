import { Injectable } from "@nestjs/common";
import { afterCommit, type Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { StorageService } from "../../../../core/storage/storage.service";
import { canWithdraw, isOwnReport } from "../../access/report-rules";
import { ReportViewerService } from "../../access/report-viewer";
import { ReportWritesRepository } from "../../access/report-writes.repository";
import { ReportNotifier } from "../../notify/report-notifier";
import { withdrawReport } from "./withdraw-report.repository";

/** Takes a request back, or deletes an own draft. */
@Injectable()
export class WithdrawService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly writes: ReportWritesRepository,
    private readonly storage: StorageService,
    private readonly notifier: ReportNotifier,
  ) {}

  async withdraw(agencyId: string, user: UserRow, reportId: string, actor: Actor): Promise<void> {
    const viewer = await this.viewers.of(agencyId, user);
    const check = { allowed: canWithdraw };
    const { report, keys } = await this.writes.change(
      agencyId,
      viewer,
      reportId,
      check,
      async (tx, report) => ({ report, keys: await withdrawReport(tx, report, actor) }),
    );
    await afterCommit(() => this.storage.removeQuietly(keys));
    if (!isOwnReport(report)) {
      await this.notifier.withdrawn(agencyId, report, report.authorUserId, viewer);
    }
  }
}
