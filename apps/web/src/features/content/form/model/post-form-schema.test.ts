import { describe, expect, it } from "vitest";
import {
  emptyPost,
  postBodyOf,
  postForm,
  postFormFor,
  PUBLIC_POST,
  stageAfterSave,
} from "./post-form-schema";
import { newMember } from "@/shared/team/team-member";
import { stepsWithErrors } from "@/shared/ui/form-steps/steps";
import { POST_STEP_FIELDS, POST_STEPS } from "./post-steps";

const values = (overrides: Partial<ReturnType<typeof emptyPost>> = {}) => ({
  ...emptyPost(),
  title: "Holiday reel",
  clientId: "8f14e45f-ceea-467f-a8f5-2b6b0a7c1d2e",
  ...overrides,
});

describe("postBodyOf", () => {
  it("sends empty fields as none and a public post without a client", () => {
    const body = postBodyOf(values({ clientId: PUBLIC_POST, link: "  ", notes: " " }), "draft");
    expect(body).toMatchObject({ clientId: null, link: null, notes: null, platform: null });
  });

  it("publishes now without a date, and schedules with one", () => {
    expect(postBodyOf(values({ time: "10:00" }), "publish")).toMatchObject({
      publishNow: true,
      date: null,
      time: null,
    });
    expect(postBodyOf(values({ date: "2027-01-05", time: "09:30" }), "publish")).toMatchObject({
      publishNow: false,
      date: "2027-01-05",
      time: "09:30",
    });
  });

  it("keeps a draft without a date, whatever was picked", () => {
    const body = postBodyOf(values({ date: "2027-01-05", time: "09:30" }), "draft");
    expect(body).toMatchObject({ publishNow: false, date: null, time: null });
  });
});

describe("postFormFor", () => {
  const messages = (canPublish: boolean, overrides: Partial<ReturnType<typeof emptyPost>>) => {
    const result = postFormFor(canPublish).safeParse(values(overrides));
    if (result.success) return {};
    return Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
  };

  it("needs a title and a client, with public as a publisher's own choice", () => {
    expect(messages(false, { title: " ", clientId: "" })).toEqual({
      title: "content.form.titleRequired",
      clientId: "content.form.clientRequired",
    });
    const missing = { clientId: "content.form.clientRequired" };
    expect(messages(true, { clientId: "" })).toEqual(missing);
    expect(messages(false, { clientId: PUBLIC_POST })).toEqual(missing);
    expect(messages(true, { clientId: PUBLIC_POST })).toEqual({});
  });

  it("needs the time of a scheduled post", () => {
    expect(messages(true, { date: "2027-01-05" })).toEqual({ time: "content.form.timeRequired" });
    expect(messages(true, { date: "2027-01-05", time: "09:30" })).toEqual({});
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
  it("follows the button pressed and the date", () => {
    expect(stageAfterSave(values(), "publish")).toBe("live");
    expect(stageAfterSave(values({ date: "2027-01-05" }), "publish")).toBe("scheduled");
    expect(stageAfterSave(values({ date: "2027-01-05" }), "draft")).toBe("draft");
  });
});

describe("steps", () => {
  it("marks the steps holding failed fields, in order", () => {
    const teammate = { ...newMember(""), assignmentNote: "x".repeat(6000) };
    const result = postForm.safeParse(
      values({ title: " ", notes: "x".repeat(6000), teammates: [teammate] }),
    );
    expect(result.success).toBe(false);
    const errors = Object.fromEntries(
      result.error!.issues.map((issue) => [issue.path[0], { message: issue.message }]),
    );
    expect(stepsWithErrors(POST_STEPS, POST_STEP_FIELDS, errors)).toEqual(["post", "team"]);
  });
});
