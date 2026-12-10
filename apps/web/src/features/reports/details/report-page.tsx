import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { reportQuery } from "../reports-queries";
import { ReportView } from "./report-view";

/** An open report, as the viewer can use it now. */
export function ReportPage() {
  const { id } = useParams({ from: "/app/activity-reports/$id" });
  const report = useQuery(reportQuery(id));
  if (report.data) return <ReportView key={id} report={report.data} />;
  if (report.isError) return <LoadFailure error={report.error} />;
  return <Skeleton className="h-96 rounded-panel" />;
}
