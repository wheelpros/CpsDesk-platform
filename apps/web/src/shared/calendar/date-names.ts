/** "November 2026", in the reading language. */
export function monthTitle(month: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

/** A day in full, as "Monday 23 November 2026". */
export function fullDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** Weekday names from a known week: 4 January 1970 was a Sunday. */
export function weekdayName(locale: string, weekday: number, narrow: boolean): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: narrow ? "narrow" : "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(1970, 0, 4 + weekday)));
}
