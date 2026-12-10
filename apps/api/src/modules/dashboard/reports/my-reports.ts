import type { MyWorkItem } from "@cpsdesk/contracts";
import { MyReportRow } from "./my-reports.repository";
import { reportProgress } from "./report-progress";

export const myReportItems = (rows: readonly MyReportRow[]): MyWorkItem[] =>
  rows.map((row) => ({ type: "report", ...row, myStatus: reportProgress(row.stage) }));
