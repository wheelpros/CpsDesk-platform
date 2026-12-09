import { describe, expect, it } from "vitest";
import { checksOf, repeatedOption } from "./checks";
import { blankDraft, newQuestion, type FormDraft } from "../draft/draft";
import { addQuestion, addSection } from "../draft/draft-edits";

const messages = (draft: FormDraft) => checksOf(draft).map((check) => check.message);
const complete = (): FormDraft => {
  const draft = { ...blankDraft(), clientId: "c", title: "Brief" };
  return addQuestion(draft, draft.sections[0]!.key, 0, { ...newQuestion("text"), prompt: "Why?" });
};

describe("checksOf", () => {
  it("asks an empty form for its client, name and first question, in page order", () => {
    expect(messages(blankDraft())).toEqual(["client", "title", "noQuestion"]);
  });

  it("is satisfied by a complete form", () => {
    expect(messages(complete())).toEqual([]);
  });

  it("asks every section for a title and a question", () => {
    expect(messages(addSection(complete(), "First"))).toEqual(["sectionTitle", "sectionEmpty"]);
  });

  it("checks a checklist for options, and for the same one twice", () => {
    const draft = complete();
    const checklist = (options: string[]) =>
      addQuestion(draft, draft.sections[0]!.key, 1, {
        ...newQuestion("checklist"),
        prompt: "Where?",
        options,
      });
    expect(messages(checklist(["", " "]))).toEqual(["noOption"]);
    expect(checksOf(checklist(["Cairo", "Giza", " Cairo "]))).toMatchObject([
      { message: "repeatedOption", values: { option: "Cairo" } },
    ]);
    expect(messages(checklist(["Cairo", ""]))).toEqual([]);
  });
});

describe("repeatedOption", () => {
  it("ignores empty options", () => {
    expect(repeatedOption(["", ""])).toBe(-1);
    expect(repeatedOption(["a", "b", "a"])).toBe(2);
  });
});
