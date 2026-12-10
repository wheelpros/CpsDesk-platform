import type { ReportRow } from "@cpsdesk/contracts";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { PhoneReports } from "./phone-reports";
import { ReportTable } from "./report-table";

/** Reports under an optional heading, such as Needs you. */
export interface ReportGroup {
  id: string;
  title?: string;
  reports: readonly ReportRow[];
}

export interface ReportRowsProps {
  groups: readonly ReportGroup[];
  /** Names whose report each is, on the team's list. */
  withPeople?: boolean;
}

/** A table on wide screens, compact rows on a phone. */
export function ReportRows(props: ReportRowsProps) {
  const isPhone = useIsPhone();
  return isPhone ? <PhoneReports {...props} /> : <ReportTable {...props} />;
}
