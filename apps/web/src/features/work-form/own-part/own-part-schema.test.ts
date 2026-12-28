import { describe, expect, it } from "vitest";
import { ownPartBodyOf, ownPartForm, ownPartValuesOf, type OwnWork } from "./own-part-schema";

const part: OwnWork = {
  status: "todo",
  requireEstimate: true,
  estimateMinutes: null,
  workNote: null,
};
const opened = { text: "<p>Old</p>", link: null };
const values = ownPartValuesOf(part, opened);
const gives = { text: true, link: true };

describe("the form a teammate fills in", () => {
  it("asks for the estimate once the work starts", () => {
    const form = ownPartForm(part, { textMax: 100, linkMax: 100 });
    const problems = (changes: Partial<typeof values>) =>
      form.safeParse({ ...values, ...changes }).error?.issues.map(({ path }) => path.join(".")) ??
      [];
    expect(problems({})).toEqual([]);
    expect(problems({ status: "in_progress" })).toEqual(["estimate"]);
    expect(problems({ status: "done", link: "not a link", text: "x".repeat(101) })).toEqual(
      expect.arrayContaining(["text", "link"]),
    );
  });

  it("sends only the texts they changed, with what each said before", () => {
    const written = { ...values, text: "<p>New</p>", link: " https://a.example " };
    expect(ownPartBodyOf(values, { part, opened, gives })).toEqual({
      status: "todo",
      workNote: "",
    });
    expect(ownPartBodyOf(written, { part, opened, gives })).toMatchObject({
      text: { from: "<p>Old</p>", to: "<p>New</p>" },
      link: { from: null, to: "https://a.example" },
    });
  });

  it("leaves out a text that isn't theirs, or is closed", () => {
    const written = { ...values, text: "<p>New</p>", link: "https://a.example" };
    const body = ownPartBodyOf(written, { part, opened, gives: { text: false, link: false } });
    expect(body).not.toHaveProperty("text");
    expect(body).not.toHaveProperty("link");
  });

  it("sends the estimate with work that has started", () => {
    const started = { ...values, status: "in_progress" as const };
    const estimate = { hours: "1", minutes: "30" };
    expect(ownPartBodyOf({ ...started, estimate }, { part, opened, gives })).toMatchObject({
      status: "in_progress",
      estimateMinutes: 90,
    });
  });
});
