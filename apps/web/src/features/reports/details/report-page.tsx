import type { ActivityReport } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { reportQuery } from "../reports-queries";
import { ReadReport } from "./read/read-report";
import { ReviewReport } from "./review/review-report";
import { WorkReport } from "./work/work-report";

/** An open report, as the viewer can use it now. */
export function ReportPage() {
  const { id } = useParams({ from: "/app/activity-reports/$id" });
  const report = useQuery(reportQuery(id));
  if (report.data) return <ReportFor key={id} report={report.data} />;
  if (report.isError) return <LoadFailure error={report.error} />;
  return <Skeleton className="h-96 rounded-panel" />;
}

/** A review belongs to one sending: once the report comes back changed, it starts again. */
const lastSending = ({ history }: ActivityReport) =>
  history.find(({ kind }) => kind === "sent")?.at;

/** Its author fills it in or fixes it, a reviewer reviews it, anyone else reads it. */
function ReportFor({ report }: { report: ActivityReport }) {
  if (report.can.send) return <WorkReport report={report} />;
  if (report.can.review) return <ReviewReport key={lastSending(report)} report={report} />;
  return <ReadReport report={report} />;
}
