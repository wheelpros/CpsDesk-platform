import { describe, expect, it } from "vitest";
import { heldSchedule, releaseLabel, scheduleBody, standingOf } from "./schedule";

const now = "2026-11-23T12:00";
const at = (date: string, time = "") => ({ date, time });

describe("where a post or phase stands", () => {
  it("keeps a draft hidden, whatever date is planned", () => {
    expect(standingOf(false, at(""), now)).toBe("draft");
    expect(standingOf(false, at("2026-12-01", "09:00"), now)).toBe("draft");
  });

  it("is live without a date, or once its date and time have come", () => {
    expect(standingOf(true, at(""), now)).toBe("live");
    expect(standingOf(true, at("2026-11-23", "12:00"), now)).toBe("live");
    expect(standingOf(true, at("2026-11-23"), now)).toBe("live");
  });

  it("waits for its time on the day itself", () => {
    expect(standingOf(true, at("2026-11-23", "12:01"), now)).toBe("scheduled");
    expect(standingOf(true, at("2026-12-01"), now)).toBe("scheduled");
  });
});

describe("the schedule sent to the API", () => {
  it("publishes now without a date, and on its date with one", () => {
    expect(scheduleBody(at("", "09:30"), "publish")).toEqual({
      date: null,
      time: null,
      publishNow: true,
      keepDraft: false,
    });
    expect(scheduleBody(at("2026-12-03", "09:30"), "publish")).toEqual({
      date: "2026-12-03",
      time: "09:30",
      publishNow: false,
      keepDraft: false,
    });
  });

  it("keeps the picked date of a draft as the planned one", () => {
    expect(scheduleBody(at("2026-12-03", "09:30"), "draft")).toEqual({
      date: "2026-12-03",
      time: "09:30",
      publishNow: false,
      keepDraft: true,
    });
  });
});

describe("holding back until the files are in", () => {
  const planned = at("2026-12-03", "09:30");
  const draft = { standing: "draft", schedule: at("") } as const;
  const scheduled = { standing: "scheduled", schedule: planned } as const;
  const live = { standing: "live", schedule: at("") } as const;

  it("saves something new or a draft as a draft first", () => {
    expect(heldSchedule({ before: draft, after: "live", schedule: at("") })).toMatchObject({
      keepDraft: true,
    });
    expect(heldSchedule({ before: draft, after: "scheduled", schedule: planned })).toMatchObject({
      keepDraft: true,
      date: "2026-12-03",
    });
  });

  it("keeps a scheduled one on its old date first when it goes out now", () => {
    expect(heldSchedule({ before: scheduled, after: "live", schedule: at("") })).toMatchObject({
      date: "2026-12-03",
      time: "09:30",
      publishNow: false,
      keepDraft: false,
    });
  });

  it("holds nothing back that stays hidden or is already out", () => {
    expect(heldSchedule({ before: draft, after: "draft", schedule: planned })).toBeNull();
    expect(heldSchedule({ before: scheduled, after: "scheduled", schedule: planned })).toBeNull();
    expect(heldSchedule({ before: live, after: "live", schedule: at("") })).toBeNull();
  });
});

describe("the publishing button", () => {
  it("names what it does", () => {
    expect(releaseLabel("draft", "live")).toBe("publish");
    expect(releaseLabel("draft", "scheduled")).toBe("schedule");
    expect(releaseLabel("live", "live")).toBe("saveChanges");
    expect(releaseLabel("scheduled", "scheduled")).toBe("saveChanges");
    expect(releaseLabel("live", "scheduled")).toBe("schedule");
    expect(releaseLabel("scheduled", "live")).toBe("publish");
  });
});
