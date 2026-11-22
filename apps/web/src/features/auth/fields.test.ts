import { describe, expect, it } from "vitest";
import { newPasswordForm } from "./fields";

const problems = (password: string, confirm: string) => {
  const result = newPasswordForm.safeParse({ password, confirm });
  return result.success ? [] : result.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`);
};

describe("newPasswordForm", () => {
  it("accepts a long enough password typed twice", () => {
    expect(problems("correct horse battery", "correct horse battery")).toEqual([]);
  });

  it("asks for at least 12 characters", () => {
    expect(problems("short", "short")).toEqual(["password: auth.passwordTooShort"]);
  });

  it("catches a confirmation that differs", () => {
    expect(problems("correct horse battery", "correct horse battery!")).toEqual([
      "confirm: auth.passwordsDiffer",
    ]);
  });
});
