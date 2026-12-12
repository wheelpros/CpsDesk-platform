import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { withTenant } from "../src/client";
import {
  activityReports,
  reportActivities,
  reportActivityReviews,
  reportReviewers,
  reportReviews,
  users,
} from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

async function staffIds(agencyId: string) {
  const rows = await withTenant(db.owner.db, agencyId, (tx) =>
    tx.select({ id: users.id }).from(users).where(eq(users.kind, "staff")),
  );
  return rows.map((row) => row.id);
}

async function newReport(
  agencyId: string,
  values: Partial<typeof activityReports.$inferInsert> = {},
) {
  const [author] = await staffIds(agencyId);
  return withTenant(db.app.db, agencyId, async (tx) => {
    const [report] = await tx
      .insert(activityReports)
      .values({ agencyId, title: "Week 50", authorUserId: author!, createdBy: author!, ...values })
      .returning();
    const [activity] = await tx
      .insert(reportActivities)
      .values({ agencyId, reportId: report!.id, position: 0, title: "Call the clients" })
      .returning();
    return { report: report!, activity: activity! };
  });
}

describe("activity reports", () => {
  it("gives a requested report a due day, and the author's own none", async () => {
    const [author, other] = await staffIds(db.acme);
    expect(await postgresError(newReport(db.acme, { createdBy: other! }))).toMatch(/due_check/);
    expect(await postgresError(newReport(db.acme, { dueDate: "2026-12-10" }))).toMatch(/due_check/);
    const requested = { authorUserId: author!, createdBy: other!, dueDate: "2026-12-10" };
    expect((await newReport(db.acme, requested)).report.status).toBe("open");
  });

  it("never marks a report sent without saying when", async () => {
    expect(await postgresError(newReport(db.acme, { status: "sent" }))).toMatch(/sent_check/);
  });

  it("refuses another agency's person as a reviewer", async () => {
    const { report } = await newReport(db.acme);
    const [outsider] = await staffIds(db.beta);
    const smuggled = withTenant(db.app.db, db.acme, (tx) =>
      tx
        .insert(reportReviewers)
        .values({ agencyId: db.acme, reportId: report.id, userId: outsider! }),
    );
    expect(await postgresError(smuggled)).toMatch(/report_reviewers_user_fk/);
  });

  it("keeps feedback with every activity that needs changes", async () => {
    const { report, activity } = await newReport(db.acme);
    const review = (feedback: string | null) =>
      withTenant(db.app.db, db.acme, async (tx) => {
        const [row] = await tx
          .insert(reportReviews)
          .values({
            agencyId: db.acme,
            reportId: report.id,
            reviewerUserId: report.authorUserId,
            result: "changes",
            sentAt: new Date(),
          })
          .returning();
        await tx.insert(reportActivityReviews).values({
          agencyId: db.acme,
          reviewId: row!.id,
          activityId: activity.id,
          result: "changes",
          feedback,
        });
      });
    expect(await postgresError(review(null))).toMatch(/feedback_check/);
    await review("Who did you reach?");
  });

  it("takes a deleted report's activities with it", async () => {
    const { report, activity } = await newReport(db.acme);
    const left = await withTenant(db.app.db, db.acme, async (tx) => {
      await tx.delete(activityReports).where(eq(activityReports.id, report.id));
      return tx.select().from(reportActivities).where(eq(reportActivities.id, activity.id));
    });
    expect(left).toEqual([]);
  });
});
