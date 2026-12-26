import { describe, expect, it } from "vitest";
import { linkField, scheduleProblems } from "./rules";

const today = "2026-11-23";

describe("the publish date and time", () => {
  it("needs a time once a date is picked", () => {
    expect(scheduleProblems({ date: "", time: "" }, { today })).toEqual({});
    expect(scheduleProblems({ date: "2026-12-01", time: "" }, { today })).toEqual({
      time: "workForm.timeRequired",
    });
    expect(scheduleProblems({ date: today, time: "09:30" }, { today })).toEqual({});
  });

  it("refuses a day that has passed, unless it was saved that way", () => {
    const past = { date: "2026-11-01", time: "09:30" };
    expect(scheduleProblems(past, { today })).toEqual({ date: "workForm.pastDate" });
    expect(scheduleProblems(past, { today, saved: past })).toEqual({});
  });

  it("leaves an older phase saved without a time as it is", () => {
    const saved = { date: "2026-11-01", time: "" };
    expect(scheduleProblems(saved, { today, saved })).toEqual({});
    expect(scheduleProblems({ date: "2026-12-01", time: "" }, { today, saved })).toEqual({
      time: "workForm.timeRequired",
    });
  });
});

describe("the link", () => {
  it("takes a web address or nothing", () => {
    const link = linkField(50);
    expect(link.safeParse(" ").success).toBe(true);
    expect(link.safeParse("https://example.com").success).toBe(true);
    expect(link.safeParse("ftp://example.com").success).toBe(false);
    expect(link.safeParse("example").success).toBe(false);
  });
});
