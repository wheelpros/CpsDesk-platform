import type { ActivityReport } from "@cpsdesk/contracts";
import { usePersonName } from "../../common/person-name";
import { ReportSource } from "../../common/report-source";

interface ReportSubtitleProps {
  report: ActivityReport;
  isMine: boolean;
}

/** Whose report it is, and who it came from. */
export function ReportSubtitle({ report, isMine }: ReportSubtitleProps) {
  const nameOf = usePersonName();
  return (
    <>
      {!isMine && (
        <>
          <bdi className="font-bold text-ink">{nameOf(report.author)}</bdi>
          {" · "}
        </>
      )}
      <ReportSource report={report} />
    </>
  );
}
