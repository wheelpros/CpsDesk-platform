/* What the dashboard asks for. */
import { z } from "zod";

/** The longest span the client calendar answers: six weeks, one month view. */
export const CALENDAR_MAX_DAYS = 42;

/** ?person= on the team's tasks. A malformed id is no filter. */
export const teamWorkQuerySchema = z.object({
  person: z.uuid().optional().catch(undefined),
});
export type TeamWorkQuery = z.infer<typeof teamWorkQuerySchema>;

const DAY_MS = 86_400_000;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** ?from=&to= on the client's calendar: both days included, at most six weeks. */
export const calendarQuerySchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine(({ from, to }) => daysBetween(from, to) >= 0, {
    message: "The range must end on or after its start",
    path: ["to"],
  })
  .refine(({ from, to }) => daysBetween(from, to) < CALENDAR_MAX_DAYS, {
    message: `The range can cover ${CALENDAR_MAX_DAYS} days at most`,
    path: ["to"],
  });
export type CalendarQuery = z.infer<typeof calendarQuerySchema>;
