import { describe, expect, it } from "vitest";
import { meetingWhen, noticeDay, noticeTime, noticeWhen } from "./notice-time";

const now = new Date(2026, 11, 9, 15, 0);
const at = (days: number, hours: number, minutes = 0) =>
  new Date(2026, 11, 9 - days, hours, minutes).toISOString();

describe("notice times", () => {
  it("group notices as today, yesterday and earlier", () => {
    expect(noticeDay(at(0, 9), now)).toBe("today");
    expect(noticeDay(at(1, 23), now)).toBe("yesterday");
    expect(noticeDay(at(5, 9), now)).toBe("earlier");
  });

  it("say how long ago today, and the clock time after", () => {
    expect(noticeTime(at(0, 14, 55), "en", now)).toMatch(/^5 min.? ago$/);
    expect(noticeTime(at(0, 12), "en", now)).toMatch(/^3 hr.? ago$/);
    expect(noticeTime(at(1, 16, 40), "en", now)).toBe("16:40");
    expect(noticeTime(at(0, 14, 55), "ar", now)).toMatch(/5/);
  });

  it("put a meeting in its own time zone", () => {
    const params = { startsAt: "2026-12-11T08:00:00.000Z", timeZone: "Africa/Cairo" };
    expect(meetingWhen(params, "en")).toContain("10:00");
  });

  it("say the last day of a contract, whatever time zone the reader is in", () => {
    expect(noticeWhen({ endsOn: "2027-01-31" }, "en")).toContain("31 Jan 2027");
    expect(noticeWhen({}, "en")).toBe("");
  });
});
