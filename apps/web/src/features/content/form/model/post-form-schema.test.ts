import { describe, expect, it } from "vitest";
import { emptyPost, postBodyOf, postForm, postFormFor, stageAfterSave } from "./post-form-schema";
import { nextStep, previousStep, stepsPassed, stepsWithErrors } from "./post-steps";

const values = (overrides: Partial<ReturnType<typeof emptyPost>> = {}) => ({
  ...emptyPost(),
  title: "Holiday reel",
  clientId: "8f14e45f-ceea-467f-a8f5-2b6b0a7c1d2e",
  ...overrides,
});

describe("postBodyOf", () => {
  it("sends empty fields as none and a blank client as a public post", () => {
    const body = postBodyOf(values({ clientId: "", link: "  ", notes: " " }), true);
    expect(body).toMatchObject({ clientId: null, link: null, notes: null, platform: null });
  });

  it("drops the date when publishing now, and the time without a date", () => {
    expect(postBodyOf(values({ publishNow: true, date: "2027-01-05" }), true)).toMatchObject({
      publishNow: true,
      date: null,
      time: null,
    });
    expect(postBodyOf(values({ time: "10:00" }), true).time).toBeNull();
  });

  it("never schedules or publishes for someone who can't publish", () => {
    const body = postBodyOf(values({ publishNow: true, date: "2027-01-05", time: "09:30" }), false);
    expect(body).toMatchObject({ publishNow: false, date: null, time: null });
  });
});

describe("postFormFor", () => {
  const messages = (canPublish: boolean, overrides: Partial<ReturnType<typeof emptyPost>>) => {
    const result = postFormFor(canPublish).safeParse(values(overrides));
    if (result.success) return {};
    return Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
  };

  it("needs a title, and a client from someone who can't publish", () => {
    expect(messages(false, { title: " ", clientId: "" })).toEqual({
      title: "content.form.titleRequired",
      clientId: "content.form.clientRequired",
    });
    expect(messages(true, { clientId: "" })).toEqual({});
  });

  it("needs the time of a scheduled post, but not when publishing now", () => {
    expect(messages(true, { date: "2027-01-05" })).toEqual({ time: "content.form.timeRequired" });
    expect(messages(true, { date: "2027-01-05", time: "09:30" })).toEqual({});
    expect(messages(true, { date: "2027-01-05", publishNow: true })).toEqual({});
  });

  it("counts the caption by its text, not its markup", () => {
    const words = "a".repeat(5000);
    expect(messages(true, { caption: `<p><strong>${words}</strong></p>` })).toEqual({});
    expect(messages(true, { caption: `<p>${words}b</p>` })).toEqual({
      caption: "content.form.tooLong",
    });
  });
});

describe("stageAfterSave", () => {
  it("follows the publish choice for publishers and stays a draft for others", () => {
    expect(stageAfterSave(values({ publishNow: true }), true)).toBe("live");
    expect(stageAfterSave(values({ date: "2027-01-05" }), true)).toBe("scheduled");
    expect(stageAfterSave(values(), true)).toBe("draft");
    expect(stageAfterSave(values({ publishNow: true }), false)).toBe("draft");
  });
});

describe("steps", () => {
  it("marks the steps holding failed fields, in order", () => {
    const result = postForm.safeParse(
      values({ title: " ", link: "ftp://x", notes: "x".repeat(6000) }),
    );
    expect(result.success).toBe(false);
    const errors = Object.fromEntries(
      result.error!.issues.map((issue) => [issue.path[0], { message: issue.message }]),
    );
    expect(stepsWithErrors(errors)).toEqual(["post", "team"]);
  });

  it("moves between neighbouring steps and stops at the ends", () => {
    expect(nextStep("post")).toBe("team");
    expect(nextStep("publish")).toBeNull();
    expect(previousStep("post")).toBeNull();
    expect(previousStep("publish")).toBe("team");
  });

  it("checks the steps left behind when moving on, and none when going back", () => {
    expect(stepsPassed("post", "team")).toEqual(["post"]);
    expect(stepsPassed("post", "publish")).toEqual(["post", "team"]);
    expect(stepsPassed("publish", "post")).toEqual([]);
    expect(stepsPassed("team", "team")).toEqual([]);
  });
});
