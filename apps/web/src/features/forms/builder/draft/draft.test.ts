import { describe, expect, it } from "vitest";
import {
  blankDraft,
  isSectioned,
  newQuestion,
  questionsOf,
  toInput,
  type FormDraft,
} from "./draft";
import {
  addQuestion,
  addSection,
  changeQuestion,
  duplicateQuestion,
  moveQuestion,
  moveToSection,
  removeSection,
} from "./draft-edits";

const named = (prompt: string) => ({ ...newQuestion("text"), prompt });
const prompts = (draft: FormDraft) =>
  draft.sections.map((section) => section.questions.map((question) => question.prompt));

function simple(...names: string[]): FormDraft {
  const draft = blankDraft();
  return names.reduce(
    (current, name, i) => addQuestion(current, current.sections[0]!.key, i, named(name)),
    draft,
  );
}

function sectioned(): FormDraft {
  const split = addSection(simple("a", "b"), "First");
  const [, second] = split.sections;
  return addQuestion(split, second!.key, 0, named("c"));
}

describe("questions", () => {
  it("start with none, and go in where they are asked for", () => {
    expect(questionsOf(blankDraft())).toEqual([]);
    const draft = simple("a", "c");
    expect(prompts(addQuestion(draft, draft.sections[0]!.key, 1, named("b")))).toEqual([
      ["a", "b", "c"],
    ]);
  });

  it("move within their section and stop at its ends", () => {
    const draft = simple("a", "b");
    const [a] = questionsOf(draft);
    expect(prompts(moveQuestion(draft, a!.key, 1))).toEqual([["b", "a"]]);
    expect(prompts(moveQuestion(draft, a!.key, -1))).toEqual([["a", "b"]]);
  });

  it("give a checklist two options to fill in", () => {
    const draft = simple("a");
    const [a] = questionsOf(draft);
    const changed = changeQuestion(draft, a!.key, { type: "checklist" });
    expect(questionsOf(changed)[0]!.options).toEqual(["", ""]);
  });

  it("are copied as new ones", () => {
    const draft = simple("a", "b");
    const saved = {
      ...draft,
      sections: [
        { ...draft.sections[0]!, questions: questionsOf(draft).map((q) => ({ ...q, id: q.key })) },
      ],
    };
    const copied = questionsOf(duplicateQuestion(saved, questionsOf(saved)[0]!.key, "copy"));
    expect(copied.map(({ key, id }) => [key === "copy", id === null])).toEqual([
      [false, false],
      [true, true],
      [false, false],
    ]);
  });
});

describe("sections", () => {
  it("name the first part when a simple form is split", () => {
    const draft = sectioned();
    expect(isSectioned(draft)).toBe(true);
    expect(draft.sections.map((section) => section.title)).toEqual(["First", ""]);
    expect(prompts(draft)).toEqual([["a", "b"], ["c"]]);
  });

  it("hand their questions on, or drop them, when deleted", () => {
    const draft = sectioned();
    const [first, second] = draft.sections;
    expect(prompts(removeSection(draft, second!.key, true))).toEqual([["a", "b", "c"]]);
    expect(prompts(removeSection(draft, first!.key, true))).toEqual([["a", "b", "c"]]);
    expect(prompts(removeSection(draft, second!.key, false))).toEqual([["a", "b"]]);
  });

  it("take a question from another section", () => {
    const draft = sectioned();
    const [a] = questionsOf(draft);
    expect(prompts(moveToSection(draft, a!.key, draft.sections[1]!.key))).toEqual([
      ["b"],
      ["c", "a"],
    ]);
  });
});

describe("toInput", () => {
  it("sends a simple form as one untitled section, trimmed", () => {
    const draft = changeQuestion(simple(" a "), questionsOf(simple("x"))[0]!.key, {});
    const input = toInput({ ...draft, title: " Brief ", description: "  " });
    expect(input).toMatchObject({
      title: "Brief",
      description: null,
      sections: [{ title: null, questions: [{ prompt: "a" }] }],
    });
  });

  it("leaves out options nobody filled in", () => {
    const draft = simple("a");
    const [a] = questionsOf(draft);
    const changed = changeQuestion(draft, a!.key, {
      type: "checklist",
      options: [" One ", "", "Two"],
    });
    expect(toInput(changed).sections[0]!.questions[0]!.options).toEqual(["One", "Two"]);
  });
});
