import type { ReportRow } from "@cpsdesk/contracts";

/** An own draft is deleted; a request nobody started is withdrawn, and its person is told. */
export const removalWords = (report: Pick<ReportRow, "requestedBy">) =>
  report.requestedBy ? "reports.withdraw" : "reports.delete";
