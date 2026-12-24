import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import type { Handover, HeldWork, StaffWork } from "../../../core/staff-work/staff-work";
import { mayReview } from "../access/report-rules";
import { ReportNotifier } from "../notify/report-notifier";
import { ReviewWorkRepository } from "./review-work.repository";

/** The reports a staff member still has to review, taken over by anyone who may review them. */
@Injectable()
export class ReviewWork implements StaffWork {
  readonly area = "reviews";

  constructor(
    private readonly work: ReviewWorkRepository,
    private readonly permissions: PermissionService,
    private readonly notifier: ReportNotifier,
  ) {}

  async heldBy(agencyId: string, from: UserRow, to: UserRow | null): Promise<HeldWork[]> {
    const reviews = await this.work.reviewsOf(agencyId, from.id);
    const reviewer = to && (await this.canReview(agencyId, to)) ? to.id : null;
    return reviews.map(({ id, title, authorId }) => ({
      id,
      title,
      at: null,
      moves: !!reviewer && reviewer !== authorId,
      clashes: false,
    }));
  }

  async handOver({ agency, from, to, actor }: Handover): Promise<void> {
    if (!(await this.canReview(agency.id, to))) return;
    const joined = await this.work.replace(agency.id, from.id, to.id, actor);
    for (const { id, title, status, authorId, authorName } of joined) {
      if (status !== "sent") continue;
      const author = { id: authorId, name: authorName };
      await this.notifier.reviewersJoined(agency.id, { id, title, stage: "review", author }, [
        to.id,
      ]);
    }
  }

  private async canReview(agencyId: string, person: UserRow): Promise<boolean> {
    return mayReview({ holds: new Set(await this.permissions.held(agencyId, person)) });
  }
}
