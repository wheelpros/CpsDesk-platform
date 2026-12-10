import { Inject, Injectable } from "@nestjs/common";
import type { CreateOwnReport, RequestReports } from "@cpsdesk/contracts";
import {
  activityReports,
  and,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { addActivities } from "./report-activities";
import { setReviewers } from "./report-reviewers";
import { isStarted } from "./report-started";

/** New reports. A form sent twice under one key makes its reports once. */
@Injectable()
export class NewReportsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async createOwn(agencyId: string, authorId: string, input: CreateOwnReport): Promise<string> {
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

  /** One report per person, each with its own copy of the plan and the requester as reviewer. */
  async request(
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

const madeEarlier = (tx: TenantTx, createdBy: string, idempotencyKey: string) =>
  tx
    .select({ id: activityReports.id })
    .from(activityReports)
    .where(
      and(
        eq(activityReports.createdBy, createdBy),
        eq(activityReports.idempotencyKey, idempotencyKey),
      ),
    );
