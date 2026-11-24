import type { Availability } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { openHoursOn } from "./open-hours";

const MONDAY = "2026-11-30";
const TUESDAY = "2026-12-01";

const hours = (over: Partial<Availability>): Availability => ({
  saved: true,
  timeZone: "UTC",
  slotMinutes: 30,
  bufferMinutes: 0,
  noticeHours: 0,
  horizonDays: 30,
  weekly: { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] },
  timeOff: [],
  ...over,
});
const weekly = { ...hours({}).weekly, mon: [["09:00", "17:00"]] as [string, string][] };

describe("open hours on the calendar", () => {
  it("are that weekday's hours", () => {
    expect(openHoursOn(hours({ weekly }), MONDAY, "UTC")).toEqual([{ start: 540, end: 1020 }]);
    expect(openHoursOn(hours({ weekly }), TUESDAY, "UTC")).toEqual([]);
  });

  it("leave out days off", () => {
    const timeOff = [{ dateFrom: MONDAY, dateTo: MONDAY, label: null }];
    expect(openHoursOn(hours({ weekly, timeOff }), MONDAY, "UTC")).toEqual([]);
  });

  it("move into the viewing zone, over midnight if need be", () => {
    const riyadh = { ...hours({}).weekly, mon: [["20:00", "23:00"]] as [string, string][] };
    const availability = hours({ weekly: riyadh });
    expect(openHoursOn(availability, MONDAY, "Asia/Riyadh")).toEqual([{ start: 1380, end: 1440 }]);
    expect(openHoursOn(availability, TUESDAY, "Asia/Riyadh")).toEqual([{ start: 0, end: 120 }]);
  });
});
