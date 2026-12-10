import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type TeamReportsPage, type TeamReportsQuery } from "@cpsdesk/contracts";
import {
  activityReports,
  and,
  sql,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { awaitsReviewBy, mineScope, needsAuthor, teamScope } from "../access/report-scope";
import type { ReportViewer } from "../access/report-viewer";
import { reportsWhere, type ListedReport } from "../parts/listed-reports.repository";
import { peopleOf } from "../people/report-people.repository";
import { filtersOf, hasStatus } from "./team-filters";

const countWhere = (condition: SQL) => sql<number>`(count(*) filter (where ${condition}))::int`;

const newestId = sql`"activity_reports"."id" desc`;

/** What was sent back, then the nearest due day, then the latest sent. */
const MINE_ORDER = [
  sql`case "activity_reports"."status" when 'returned' then 0 when 'open' then 1 else 2 end`,
  sql`case when "activity_reports"."status" = 'open' then "activity_reports"."due_date" end nulls last`,
  sql`coalesce("activity_reports"."sent_at", "activity_reports"."created_at") desc`,
  newestId,
];

/** What waits for the viewer, then the rest of what isn't finished, then the latest. */
const teamOrder = (viewer: ReportViewer) => [
  sql`case when ${awaitsReviewBy(viewer)} then 0
    when "activity_reports"."status" = 'reviewed' then 2 else 1 end`,
  sql`coalesce("activity_reports"."sent_at", "activity_reports"."created_at") desc`,
  newestId,
];

/** My reports and the Team list. Every query runs inside the agency's transaction. */
@Injectable()
export class ReportListsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async mine(agencyId: string, viewer: ReportViewer, page: number) {
    const where = mineScope(viewer.id);
    return withTenant(this.db, agencyId, async (tx) => {
      const listed = await pageOfRows(tx, viewer, where, MINE_ORDER, page);
      const [counts] = await tx
        .select({ total: countWhere(sql`true`), needsYou: countWhere(needsAuthor) })
        .from(activityReports)
        .where(where);
      return { ...listed, ...counts! };
    });
  }

  async team(agencyId: string, viewer: ReportViewer, query: TeamReportsQuery) {
    const visible = teamScope(viewer);
    const where = and(visible, ...filtersOf(query));
    return withTenant(this.db, agencyId, async (tx) => {
      const listed = await pageOfRows(tx, viewer, where, teamOrder(viewer), query.page);
      const [matching] = await tx
        .select({ total: countWhere(sql`true`) })
        .from(activityReports)
        .where(where);
      return { ...listed, total: matching!.total, counts: await tilesOf(tx, visible) };
    });
  }
}

async function pageOfRows(
  tx: TenantTx,
  viewer: ReportViewer,
  where: SQL | undefined,
  order: SQL[],
  page: number,
) {
  const rows: ListedReport[] = await reportsWhere(tx, viewer.id, where)
    .orderBy(...order)
    .limit(PAGE_SIZE)
    .offset(offsetOf(page));
  const ids = rows.flatMap(({ report }) => [report.authorUserId, report.createdBy]);
  return { rows, person: await peopleOf(tx, ids) };
}

async function tilesOf(tx: TenantTx, visible: SQL): Promise<TeamReportsPage["counts"]> {
  const [counts] = await tx
    .select({
      review: countWhere(hasStatus("review")),
      changes: countWhere(hasStatus("changes")),
      unsent: countWhere(hasStatus("unsent")),
      overdue: countWhere(hasStatus("overdue")),
    })
    .from(activityReports)
    .where(visible);
  return counts!;
}
