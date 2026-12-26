import { Injectable } from "@nestjs/common";
import type { ActivityReport, NotificationType } from "@cpsdesk/contracts";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { ReportStaffRepository } from "../people/report-staff.repository";

type ReportNotice = Extract<NotificationType, `reports.${string}`>;
type Person = { id: string; name: string };
type Reported = Pick<ActivityReport, "id" | "title">;
type InReview = Reported &
  Pick<ActivityReport, "stage"> & { author: Pick<ActivityReport["author"], "id" | "name"> };

/** Tells people about a report once the change to it has committed. */
@Injectable()
export class ReportNotifier {
  constructor(
    private readonly notifications: NotificationRecorder,
    private readonly staff: ReportStaffRepository,
  ) {}

  requested(agencyId: string, report: Reported, authorId: string, by: Person) {
    return this.tell(agencyId, "reports.requested", report, [authorId], by);
  }

  planChanged(agencyId: string, report: ActivityReport, by: Person) {
    return this.tell(agencyId, "reports.plan_changed", report, [report.author.id], by);
  }

  /** Every notice about the report, this one included, then says it is no longer available. */
  async withdrawn(agencyId: string, report: Reported, authorId: string, by: Person) {
    await this.tell(agencyId, "reports.withdrawn", report, [authorId], by);
    await this.notifications.targetGone(agencyId, "reports.withdrawn", report.id);
  }

  /** The active reviewers, or the Director when none is left. */
  async sent(agencyId: string, report: ActivityReport, by: Person) {
    const staff = await this.staff.active(agencyId);
    const chosen = new Set(report.reviewers.map((reviewer) => reviewer.id));
    const reviewers = staff.filter((person) => chosen.has(person.id));
    const recipients = reviewers.length
      ? reviewers
      : staff.filter((person) => person.role === DIRECTOR_ROLE);
    const recipientIds = recipients.map((person) => person.id);
    await this.tell(agencyId, "reports.sent", report, recipientIds, by);
  }

  /** Reviewers who joined a report that already waits hear of it as if it were just sent. */
  async reviewersJoined(agencyId: string, report: InReview, joined: string[]) {
    if (report.stage !== "review" || !joined.length) return;
    await this.notifications.notify(agencyId, {
      type: "reports.sent",
      targetId: report.id,
      params: { title: report.title, actor: report.author.name ?? "" },
      recipientIds: joined,
      actorUserId: report.author.id,
    });
  }

  reviewed(agencyId: string, report: ActivityReport, by: Person) {
    const type = report.stage === "reviewed" ? "reports.reviewed" : "reports.returned";
    return this.tell(agencyId, type, report, [report.author.id], by);
  }

  async dueToday(agencyId: string, report: Reported, authorId: string) {
    await this.notifications.notify(agencyId, {
      type: "reports.due_today",
      targetId: report.id,
      params: { title: report.title },
      recipientIds: [authorId],
      actorUserId: null,
    });
  }

  private async tell(
    agencyId: string,
    type: Exclude<ReportNotice, "reports.due_today">,
    report: Reported,
    recipientIds: string[],
    by: Person,
  ): Promise<void> {
    await this.notifications.notify(agencyId, {
      type,
      targetId: report.id,
      params: { title: report.title, actor: by.name },
      recipientIds,
      actorUserId: by.id,
    });
  }
}
