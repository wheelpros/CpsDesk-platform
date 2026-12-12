import { Inject, Injectable } from "@nestjs/common";
import type { CreateOwnReport } from "@cpsdesk/contracts";
import { activityReports, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import { addActivities } from "../../parts/report-activities.repository";
import { setReviewers } from "../../parts/report-reviewers.repository";
import { isStarted } from "../../parts/report-started";
import { madeEarlier } from "../made-earlier.repository";

@Injectable()
export class OwnReportsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(agencyId: string, authorId: string, input: CreateOwnReport): Promise<string> {
    const { title, endOfDay, activities, reviewerIds, idempotencyKey } = input;
    return withTenant(this.db, agencyId, async (tx) => {
      const [made] = await tx
        .insert(activityReports)
        .values({
          agencyId,
          title,
          authorUserId: authorId,
          createdBy: authorId,
          ...endOfDay,
          startedAt: isStarted(activities, endOfDay) ? new Date() : null,
          idempotencyKey,
        })
        .onConflictDoNothing()
        .returning({ id: activityReports.id });
      if (!made) return (await madeEarlier(tx, authorId, idempotencyKey!))[0]!.id;
      await addActivities(tx, agencyId, made.id, activities);
      await setReviewers(tx, agencyId, made.id, reviewerIds);
      return made.id;
    });
  }
}
