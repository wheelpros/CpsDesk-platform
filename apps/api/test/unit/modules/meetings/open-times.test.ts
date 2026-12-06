import { describe, expect, it } from "vitest";
import { openTimes, type OpenHours } from "../../../../src/modules/meetings/rules/time";

const hours = (over: Partial<OpenHours> = {}): OpenHours => ({
  timeZone: "Asia/Riyadh",
  slotMinutes: 60,
  bufferMinutes: 0,
  noticeHours: 0,
  horizonDays: 90,
  weekly: { mon: [["09:00", "12:00"]], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] },
  ...over,
});
const now = new Date("2027-01-01T00:00:00Z");
// 2027-01-04 is a Monday.
const monday = { fromDate: "2027-01-04", toDate: "2027-01-04" };
const iso = (slots: Date[]) => slots.map((s) => s.toISOString());

describe("open times", () => {
  it("cut the day's hours into slots in the staff member's own zone", () => {
    const slots = openTimes({
      hours: hours(),
      timeOff: [],
      busy: [],
      ...monday,
      durationMinutes: 60,
      now,
    });
    expect(iso(slots)).toEqual([
      "2027-01-04T06:00:00.000Z",
      "2027-01-04T07:00:00.000Z",
      "2027-01-04T08:00:00.000Z",
    ]);
  });

  it("only offer a slot the whole meeting fits in", () => {
    const slots = openTimes({
      hours: hours(),
      timeOff: [],
      busy: [],
      ...monday,
      durationMinutes: 90,
      now,
    });
    expect(slots).toHaveLength(2);
  });

  it("skip meetings, with the buffer either side", () => {
    const busy = [{ startsAt: new Date("2027-01-04T07:00:00Z"), durationMinutes: 30 }];
    const plain = openTimes({
      hours: hours(),
      timeOff: [],
      busy,
      ...monday,
      durationMinutes: 60,
      now,
    });
    expect(iso(plain)).toEqual(["2027-01-04T06:00:00.000Z", "2027-01-04T08:00:00.000Z"]);
    const buffered = openTimes({
      hours: hours({ bufferMinutes: 30 }),
      timeOff: [],
      busy,
      ...monday,
      durationMinutes: 60,
      now,
    });
    expect(iso(buffered)).toEqual(["2027-01-04T08:00:00.000Z"]);
  });

  it("skip days off and respect the notice and horizon", () => {
    const off = openTimes({
      hours: hours(),
      timeOff: [{ dateFrom: "2027-01-03", dateTo: "2027-01-04" }],
      busy: [],
      ...monday,
      durationMinutes: 60,
      now,
    });
    expect(off).toEqual([]);
    const notice = openTimes({
      hours: hours({ noticeHours: 1 }),
      timeOff: [],
      busy: [],
      ...monday,
      durationMinutes: 60,
      now: new Date("2027-01-04T06:30:00Z"),
    });
    expect(iso(notice)).toEqual(["2027-01-04T08:00:00.000Z"]);
    const far = openTimes({
      hours: hours({ horizonDays: 1 }),
      timeOff: [],
      busy: [],
      ...monday,
      durationMinutes: 60,
      now,
    });
    expect(far).toEqual([]);
  });

  it("follow summer time changes", () => {
    const london = hours({
      timeZone: "Europe/London",
      weekly: { ...hours().weekly, mon: [], sun: [["09:00", "10:00"]] },
    });
    const winter = openTimes({
      hours: london,
      timeOff: [],
      busy: [],
      fromDate: "2027-03-21",
      toDate: "2027-03-21",
      durationMinutes: 60,
      now,
    });
    const summer = openTimes({
      hours: london,
      timeOff: [],
      busy: [],
      fromDate: "2027-03-28",
      toDate: "2027-03-28",
      durationMinutes: 60,
      now,
    });
    expect(iso(winter)).toEqual(["2027-03-21T09:00:00.000Z"]);
    expect(iso(summer)).toEqual(["2027-03-28T08:00:00.000Z"]);
  });
});
