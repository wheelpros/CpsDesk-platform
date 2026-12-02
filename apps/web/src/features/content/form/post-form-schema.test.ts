import { describe, expect, it } from "vitest";
import { emptyPost, postBodyOf, postForm, stageAfterSave } from "./post-form-schema";
import { nextStep, previousStep, stepsWithErrors } from "./post-steps";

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
});
