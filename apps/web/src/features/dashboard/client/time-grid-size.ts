import { ROW_MINUTES, type HourRange } from "./time-grid-layout";

/** One half-hour row, in pixels. */
export const ROW_HEIGHT = 26;

export const heightOf = (minutes: number) => (minutes / ROW_MINUTES) * ROW_HEIGHT;
export const topOf = (minute: number, hours: HourRange) => heightOf(minute - hours.from * 60);
