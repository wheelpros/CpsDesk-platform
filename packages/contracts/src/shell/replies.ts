import { z } from "zod";

const countSchema = z.number().int().nonnegative();

/**
 * Badge numbers for the menu. A count is left out when the person may not see
 * it or its module doesn't exist yet, so an empty object is a valid answer.
 */
export const shellCountsSchema = z
  .object({
    /** Team forms waiting on this staff member. */
    teamForms: countSchema,
    /** Unread messages. */
    messages: countSchema,
    /** Unread notifications. */
    notifications: countSchema,
    /** Activity reports waiting on this staff member: today's still open, or sent back. */
    activityReports: countSchema,
    /** New leads this staff member can work. */
    inquiries: countSchema,
    /** Contracts waiting for this person's signature. */
    contracts: countSchema,
    /** On the sales desk: demo requests nobody has looked at yet. */
    demoRequests: countSchema,
  })
  .partial();
export type ShellCounts = z.infer<typeof shellCountsSchema>;
