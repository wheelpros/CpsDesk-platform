import type { ActivityReport } from "@cpsdesk/contracts";
import { ReadReport } from "./read/read-report";
import { ReviewReport } from "./review/review-report";
import { WorkReport } from "./work/work-report";

/** A review belongs to one sending: once the report comes back changed, it starts again. */
export const lastSending = ({ history }: ActivityReport) =>
  history.find(({ kind }) => kind === "sent")?.at;

/** Its author fills it in or fixes it, a reviewer reviews it, anyone else reads it. */
export function ReportView({ report }: { report: ActivityReport }) {
  if (report.can.send) return <WorkReport report={report} />;
  if (report.can.review) return <ReviewReport key={lastSending(report)} report={report} />;
  return <ReadReport report={report} />;
}
