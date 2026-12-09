import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT, stepErrors, toRequest } from "./announcement-draft";

describe("an announcement draft", () => {
  it("needs someone chosen when it isn't for everyone", () => {
    expect(stepErrors({ ...EMPTY_DRAFT, everyone: false }, "audience")).toEqual({
      recipients: "pickSomeone",
    });
    expect(stepErrors(EMPTY_DRAFT, "audience")).toEqual({});
  });

  it("needs a title and a message", () => {
    expect(stepErrors({ ...EMPTY_DRAFT, title: " " }, "message")).toEqual({
      title: "required",
      body: "required",
    });
  });

  it("sends trimmed text, and no names when it is for everyone", () => {
    const draft = { ...EMPTY_DRAFT, title: " Hi ", body: " Text ", recipientIds: ["x"] };
    expect(toRequest(draft)).toMatchObject({ title: "Hi", body: "Text", recipientIds: [] });
  });
});
