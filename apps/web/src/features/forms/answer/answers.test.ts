import type { FormQuestion } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { draftOf, fitAnswers, isFilled, isMissing } from "./answers";

const ask = (id: string, input: Partial<FormQuestion> = {}): FormQuestion => ({
  id,
  type: "text",
  prompt: id,
  required: true,
  options: [],
  single: false,
  ...input,
});
const file = new File(["x"], "logo.png");

describe("isFilled", () => {
  it("takes blank text and no choices as unanswered", () => {
    expect([undefined, "  ", [], "a", ["a"], file].map(isFilled)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
  });
});

describe("isMissing", () => {
  it("only concerns required questions", () => {
    expect(isMissing(ask("a"), {})).toBe(true);
    expect(isMissing(ask("a", { required: false }), {})).toBe(false);
    expect(isMissing(ask("a"), { a: "yes" })).toBe(false);
  });
});

describe("fitAnswers", () => {
  it("drops answers to questions that were removed or changed type", () => {
    const questions = [ask("a"), ask("b", { type: "file" })];
    expect(fitAnswers(questions, { a: "yes", b: "old text", gone: "x" })).toEqual({ a: "yes" });
  });

  it("keeps the choices that are still options", () => {
    const questions = [ask("a", { type: "checklist", options: ["x", "y"] })];
    expect(fitAnswers(questions, { a: ["x", "z"] })).toEqual({ a: ["x"] });
  });

  it("drops several choices where only one is asked now", () => {
    const questions = [ask("a", { type: "checklist", options: ["x", "y"], single: true })];
    expect(fitAnswers(questions, { a: ["x", "y"] })).toEqual({});
  });
});

describe("draftOf", () => {
  it("keeps what can be saved: no files, nothing blank", () => {
    expect(draftOf({ a: "yes", b: " ", c: [], d: ["x"], e: file })).toEqual({ a: "yes", d: ["x"] });
  });
});
