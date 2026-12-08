import { WEEKDAYS, type Availability } from "@cpsdesk/contracts";
import {
  DAY_MINUTES,
  minuteOf,
  type MinuteSpan,
} from "@/shared/calendar/time-grid/time-grid-layout";
import { browserZone } from "@/shared/lib/time/time-zones";
import { addDays, clockOf, dayOf, instantOf } from "../meeting-time";

/** Monday first, as WEEKDAYS is; getUTCDay() starts on Sunday. */
const weekdayOf = (day: string) => WEEKDAYS[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7]!;

const isOff = ({ timeOff }: Availability, day: string) =>
  timeOff.some(({ dateFrom, dateTo }) => day >= dateFrom && day <= dateTo);

/**
 * When a staff member is open on a day, as minutes of that day in the viewing
 * zone. Their hours are kept in their own zone, so the day before or after
 * there can reach into this one.
 */
export function openHoursOn(
  availability: Availability,
  day: string,
  zone = browserZone(),
): MinuteSpan[] {
  const edge = (instant: string) => {
    const at = dayOf(instant, zone);
    if (at < day) return 0;
    return at > day ? DAY_MINUTES : minuteOf(clockOf(instant, zone));
  };
  return [-1, 0, 1]
    .map((by) => addDays(day, by))
    .filter((theirs) => !isOff(availability, theirs))
    .flatMap((theirs) =>
      availability.weekly[weekdayOf(theirs)].map(([from, to]) => ({
        start: edge(instantOf(theirs, from, availability.timeZone)),
        end: edge(instantOf(theirs, to, availability.timeZone)),
      })),
    )
    .filter(({ start, end }) => start < end);
}
