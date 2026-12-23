import { describe, expect, it } from "vitest";
import { FORM_STATUSES, type FormQuestion } from "@cpsdesk/contracts";
import { actionsOn, checkAnswers } from "../../../../src/modules/forms/form-rules";

const ask = (id: string, input: Partial<FormQuestion> = {}): FormQuestion => ({
  id,
  type: "text",
  prompt: id,
  required: false,
  options: [],
  single: false,
  ...input,
});

const writer = { reviews: false, director: false };
const reviewer = { reviews: true, director: false };

describe("actionsOn", () => {
  const author = { authored: true, inScope: true, responseOpen: false };

  it("closes a form for good once it is answered or withdrawn", () => {
    for (const status of FORM_STATUSES) {
      const isOpen = status !== "completed" && status !== "withdrawn";
      const actions = actionsOn({ ...author, status }, writer);
      expect(actions).toMatchObject({ edit: isOpen, withdraw: isOpen, sendAgain: true });
    }
  });

  it("lets a reviewer decide outside their clients, but not edit", () => {
    const facts = { authored: false, inScope: false, responseOpen: false };
    expect(actionsOn({ ...facts, status: "review" }, reviewer)).toMatchObject({
      edit: false,
      review: true,
      withdraw: true,
    });
    expect(actionsOn({ ...facts, status: "with_client" }, reviewer).review).toBe(false);
  });

  it("gives someone who only reads answers nothing else", () => {
    const reader = { authored: false, inScope: true, responseOpen: true, status: "completed" };
    expect(actionsOn({ ...reader, status: "completed" }, writer)).toEqual({
      edit: false,
      review: false,
      withdraw: false,
      delete: false,
      sendAgain: false,
      readResponse: true,
    });
  });

  it("lets authors and reviewers delete a form, but answers only its author or the Director", () => {
    const others = { ...author, authored: false };
    for (const status of FORM_STATUSES) {
      const isAnswered = status === "completed";
      expect(actionsOn({ ...author, status }, writer).delete).toBe(true);
      expect(actionsOn({ ...others, status }, writer).delete).toBe(false);
      expect(actionsOn({ ...others, status }, reviewer).delete).toBe(!isAnswered);
      expect(actionsOn({ ...others, status }, { reviews: true, director: true }).delete).toBe(true);
    }
  });
});

describe("checkAnswers", () => {
  it("counts blank and empty answers as skipped", () => {
    const questions = [ask("a"), ask("b", { type: "checklist", options: ["x"] })];
    const answers = [
      { questionId: "a", value: { text: "  " } },
      { questionId: "b", value: { choices: [] } },
    ];
    expect(checkAnswers(questions, answers)).toEqual({ typed: [], files: [] });
  });

  it("names the first required question left out", () => {
    const questions = [ask("a", { required: true }), ask("b", { required: true })];
    const answers = [{ questionId: "a", value: { text: "yes" } }];
    expect(checkAnswers(questions, answers)).toEqual({ questionId: "b", problem: "required" });
  });

  it("keeps choices as they are written, commas and all", () => {
    const questions = [ask("a", { type: "checklist", options: ["Red, blue", "Green"] })];
    const answers = [{ questionId: "a", value: { choices: ["Red, blue"] } }];
    expect(checkAnswers(questions, answers)).toMatchObject({
      typed: [{ choices: ["Red, blue"] }],
    });
  });

  it("refuses the same choice twice and a second choice where one is asked", () => {
    const many = ask("a", { type: "checklist", options: ["x", "y"] });
    const one = { ...many, single: true };
    const answer = (...choices: string[]) => [{ questionId: "a", value: { choices } }];
    expect(checkAnswers([many], answer("x", "x"))).toMatchObject({ problem: "invalid" });
    expect(checkAnswers([one], answer("x", "y"))).toMatchObject({ problem: "invalid" });
    expect(checkAnswers([one], answer("y"))).toMatchObject({ typed: [{ choices: ["y"] }] });
  });
});
