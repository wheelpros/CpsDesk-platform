import { describe, expect, it } from "vitest";
import { dayHeading } from "./event-day";

const now = new Date(2026, 11, 9, 15, 0);
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour).toISOString();

describe("the day an event is listed under", () => {
  it("says today and yesterday in words", () => {
    expect(dayHeading(at(9, 0), "en", now)).toEqual({ relative: "today" });
    expect(dayHeading(at(8, 23), "en", now)).toEqual({ relative: "yesterday" });
  });

  it("gives older days in full, in the reader's language with Western digits", () => {
    expect(dayHeading(at(7), "en", now).date).toBe("Monday, 7 December 2026");
    expect(dayHeading(at(7), "ar", now).date).toMatch(/7/);
  });
});
