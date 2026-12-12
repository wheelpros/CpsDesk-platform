import type { TeamWorkItem } from "@cpsdesk/contracts";
import { photoUrlOf } from "../../photos/photo-url";
import { reportProgress } from "./report-progress";
import { TeamReportRow } from "./team-reports.repository";

export const teamReportItems = (
  rows: readonly TeamReportRow[],
  person: string | undefined,
): TeamWorkItem[] =>
  rows
    .filter(({ waitingFor }) => !person || waitingFor.some((p) => p.userId === person))
    .map(({ waitingFor, ...report }) => {
      const status = reportProgress(report.stage);
      return {
        type: "report",
        ...report,
        status,
        people: waitingFor.map(({ userId, name, photoSha256 }) => ({
          userId,
          name,
          photoUrl: photoUrlOf(userId, photoSha256),
          status,
        })),
      };
    });
