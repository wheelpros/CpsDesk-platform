import type { ActivityReport } from "@cpsdesk/contracts";

/** What a confirmation summary calls a report and its activities. */
export const reportNames = ({ id, title, activities }: ActivityReport) =>
  Object.fromEntries([[id, title], ...activities.map((a) => [a.id, a.title])]);
