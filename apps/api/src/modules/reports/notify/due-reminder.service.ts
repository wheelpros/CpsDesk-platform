import { Injectable, type OnModuleInit } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { DueReminderRepository } from "./due-reminder.repository";
import { reminderTime } from "./reminder-time";
import { ReportNotifier } from "./report-notifier";

const QUEUE = "report-due-reminder";

export interface DueReminderJob {
  agencyId: string;
  reportId: string;
  dueDate: string;
}

/**
 * One reminder on the afternoon a requested report is due. A waiting job can't
 * be cancelled, so it looks at the report again when its time comes: one that
 * was sent, withdrawn or moved to another day is left alone.
 */
@Injectable()
export class DueReminderService implements OnModuleInit {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly reports: DueReminderRepository,
    private readonly notifier: ReportNotifier,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<DueReminderJob>(QUEUE, (job) => this.remind(job));
  }

  /** Nothing is scheduled for a report asked for after that afternoon's reminder. */
  async schedule(agency: AgencyRow, reportId: string, dueDate: string): Promise<void> {
    const delay = reminderTime(dueDate, agency.timeZone).getTime() - Date.now();
    if (delay <= 0) return;
    const job: DueReminderJob = { agencyId: agency.id, reportId, dueDate };
    await this.jobs.schedule(QUEUE, `${agency.id}.${reportId}.${dueDate}`, job, delay);
  }

  async remind({ agencyId, reportId, dueDate }: DueReminderJob): Promise<void> {
    const report = await this.reports.stillDue(agencyId, reportId, dueDate);
    if (report) await this.notifier.dueToday(agencyId, report, report.authorId);
  }
}
