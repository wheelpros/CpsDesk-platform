import type { ReportRow } from "@cpsdesk/contracts";
import { canEdit, canWithdraw } from "../access/report-rules";
import type { ReportViewer } from "../access/report-viewer";
import { ListedReport } from "../parts/listed-reports.repository";
import { presentSummary } from "../parts/report-summary";
import type { PersonLookup } from "../people/report-people.repository";

export function presentRow(
  viewer: ReportViewer,
  row: ListedReport,
  person: PersonLookup,
): ReportRow {
  const facts = { ...row.report, isReviewer: row.isReviewer };
  return {
    ...presentSummary(row, person),
    can: { edit: canEdit(viewer, facts), withdraw: canWithdraw(viewer, facts) },
  };
}
