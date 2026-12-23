import { twoStepCodeSchema } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { codeForm, type CodeKind } from "./code-schema";

const read = (kind: CodeKind, code: string) =>
  codeForm(kind).safeParse({ code, trustDevice: false }).data?.code;

describe("a typed code", () => {
  it("may have the space an authenticator app shows", () => {
    expect(read("digits", " 123 456 ")).toBe("123456");
  });

  it("must be complete", () => {
    expect(read("digits", "12345")).toBeUndefined();
    expect(read("digits", "12345a")).toBeUndefined();
    expect(read("recovery", "ABCDE")).toBeUndefined();
  });

  it("may be a recovery code in any case, with or without its dash", () => {
    expect(read("recovery", "abcde-23456")).toBe("abcde23456");
    expect(read("recovery", "ABCDE 23456")).toBe("ABCDE23456");
  });

  it("is one the API accepts too", () => {
    expect(twoStepCodeSchema.safeParse(read("digits", "123 456")).success).toBe(true);
    expect(twoStepCodeSchema.safeParse(read("recovery", "abcde-23456")).success).toBe(true);
  });
});
