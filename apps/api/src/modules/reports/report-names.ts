import type { ActivityReport } from "@cpsdesk/contracts";
import type { RecordNames } from "../mcp/changes/record-names";

/** What a confirmation summary calls a report and its activities. */
export const reportNames = ({ id, title, activities }: ActivityReport): RecordNames =>
  Object.fromEntries([[id, title], ...activities.map((a) => [a.id, a.title])]);
