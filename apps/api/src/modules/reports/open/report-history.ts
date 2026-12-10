import type { ReportEvent } from "@cpsdesk/contracts";
import type { activityReports } from "@cpsdesk/db";
import { isOwnReport } from "../access/report-rules";
import type { ReviewRow } from "../parts/report-reviews.repository";
import type { PersonLookup } from "../people/report-people.repository";

type ReportRow = typeof activityReports.$inferSelect;

/**
 * The report's story, newest first, told from the report and its reviews.
 * Each review remembers the sending it answered; after a reopening the same
 * sending is answered twice, and shows once.
 */
export function historyOf(
  report: ReportRow,
  reviews: readonly ReviewRow[],
  person: PersonLookup,
): ReportEvent[] {
  const event = (
    kind: ReportEvent["kind"],
    at: Date,
    userId: string,
    extra: Partial<Pick<ReportEvent, "note" | "changes">> = {},
  ) => ({ kind, at, by: person(userId).name, note: null, changes: 0, ...extra });

  const sendings = new Set(reviews.map((review) => review.sentAt.getTime()));
  if (report.sentAt) sendings.add(report.sentAt.getTime());

  const events = [
    event(isOwnReport(report) ? "created" : "requested", report.createdAt, report.createdBy),
    ...(report.startedAt && !isOwnReport(report)
      ? [event("started", report.startedAt, report.authorUserId)]
      : []),
    ...[...sendings].map((at) => event("sent", new Date(at), report.authorUserId)),
    ...reviews.flatMap((review) => [
      event(
        review.result === "approved" ? "reviewed" : "returned",
        review.createdAt,
        review.reviewerUserId,
        { note: review.note, changes: review.changes },
      ),
      ...(review.reopenedAt && review.reopenedBy
        ? [event("reopened", review.reopenedAt, review.reopenedBy)]
        : []),
    ]),
  ];
  return events
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map((entry) => ({ ...entry, at: entry.at.toISOString() }));
}
