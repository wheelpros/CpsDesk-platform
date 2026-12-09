import { agencyToday, inquiries, sql, type SQL } from "@cpsdesk/db";

/** Open, and its last day hasn't passed where the agency is. */
export const takingAnswers: SQL<boolean> = sql<boolean>`(${inquiries.status} = 'open'
  and (${inquiries.closesOn} is null or ${inquiries.closesOn} >= ${agencyToday}))`;
