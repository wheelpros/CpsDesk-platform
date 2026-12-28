import type { PostInput } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { emptyPost, postBodyOf, postForm, postFormFor, PUBLIC_POST } from "./post-form-schema";
import { scheduleBody } from "@/features/work-form/model/schedule";
import { newMember } from "@/shared/team/team-member";
import { stepsWithErrors } from "@/shared/ui/form-steps/steps";
import { POST_STEP_FIELDS, POST_STEPS } from "./post-steps";

const own = { userId: "me" };

const values = (overrides: Partial<ReturnType<typeof emptyPost>> = {}) => ({
  ...emptyPost(own),
  title: "Holiday reel",
  clientId: "8f14e45f-ceea-467f-a8f5-2b6b0a7c1d2e",
  ...overrides,
});

describe("postBodyOf", () => {
  it("sends empty fields as none and a public post without a client", () => {
    const unplanned = scheduleBody({ date: "", time: "" }, "draft");
    const body = postBodyOf(
      values({ clientId: PUBLIC_POST, link: "  ", notes: " " }),
      unplanned,
      own,
    );
    expect(body).toMatchObject({ clientId: null, link: null, notes: null, platform: null });
  });

  it("sends the schedule it is given, not the picked one", () => {
    const planned = scheduleBody({ date: "2027-01-05", time: "09:30" }, "draft");
    expect(postBodyOf(values(), planned, own)).toMatchObject(planned);
  });
});

describe("postFormFor", () => {
  const messages = (canPublish: boolean, overrides: Partial<ReturnType<typeof emptyPost>>) => {
    const result = postFormFor({ canPublish, today: "2026-12-24", own }).safeParse(
      values(overrides),
    );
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
    expect(messages(true, { date: "2027-01-05" })).toEqual({ time: "workForm.timeRequired" });
    expect(messages(true, { date: "2027-01-05", time: "09:30" })).toEqual({});
  });

  it("asks the writer for their own estimate, on the team's step", () => {
    const me = { ...newMember<PostInput>("me"), requireEstimate: true };
    expect(messages(true, { teammates: [me] })).toEqual({});
    expect(messages(true, { teammates: [{ ...me, status: "in_progress" }] })).toEqual({
      own: "estimates.invalid",
    });
    expect(POST_STEP_FIELDS.team).toContain("own");
  });

  it("counts the caption by its text, not its markup", () => {
    const words = "a".repeat(5000);
    expect(messages(true, { caption: `<p><strong>${words}</strong></p>` })).toEqual({});
    expect(messages(true, { caption: `<p>${words}b</p>` })).toEqual({
      caption: "shared.tooLong",
    });
  });
});

describe("steps", () => {
  it("marks the steps holding failed fields, in order", () => {
    const teammate = { ...newMember<PostInput>(""), assignmentNote: "x".repeat(6000) };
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
