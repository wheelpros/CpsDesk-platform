import { Inject, Injectable } from "@nestjs/common";
import type { RequestReports } from "@cpsdesk/contracts";
import { activityReports, recordAudit, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import { addActivities } from "../../parts/report-activities.repository";
import { setReviewers } from "../../parts/report-reviewers.repository";
import { madeEarlier } from "../made-earlier.repository";

@Injectable()
export class RequestsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** One report per person, each with its own copy of the plan and the requester as reviewer. */
  async create(
    agencyId: string,
    requesterId: string,
    input: RequestReports,
    actor: Actor,
  ): Promise<{ ids: string[]; made: { id: string; authorId: string }[] }> {
    const { title, dueDate, activities, personIds, idempotencyKey } = input;
    return withTenant(this.db, agencyId, async (tx) => {
      const made = await tx
        .insert(activityReports)
        .values(
          personIds.map((authorUserId) => ({
            agencyId,
            title,
            authorUserId,
            createdBy: requesterId,
            dueDate,
            idempotencyKey,
          })),
        )
        .onConflictDoNothing()
        .returning({ id: activityReports.id, authorId: activityReports.authorUserId });
      for (const { id, authorId } of made) {
        await addActivities(tx, agencyId, id, activities);
        await setReviewers(tx, agencyId, id, [requesterId]);
        await recordAudit(tx, agencyId, actor, {
          action: "report.requested",
          targetType: "activity_report",
          targetId: id,
          after: { title, userId: authorId, dueDate },
        });
      }
      const all = idempotencyKey ? await madeEarlier(tx, requesterId, idempotencyKey) : made;
      return { ids: all.map((report) => report.id), made };
    });
  }
}
