import { HELP_ANSWER_TEXT_MAX_LENGTH } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { questionForm } from "./question-form-schema";

const problemsOf = (values: object) =>
  questionForm
    .safeParse({ question: "How do I pay?", answer: "<p>Online.</p>", hidden: false, ...values })
    .error?.issues.map(({ message }) => message);

describe("questionForm", () => {
  it("takes a question with a formatted answer", () => {
    expect(problemsOf({})).toBeUndefined();
  });

  it("asks for what is missing, seeing through empty formatting", () => {
    expect(problemsOf({ question: "  " })).toEqual(["helpCenter.write.questionRequired"]);
    expect(problemsOf({ answer: "<p><br></p>" })).toEqual(["helpCenter.write.answerRequired"]);
  });

  it("measures the answer without its formatting", () => {
    const longest = "a".repeat(HELP_ANSWER_TEXT_MAX_LENGTH);
    expect(problemsOf({ answer: `<p><b>${longest}</b></p>` })).toBeUndefined();
    expect(problemsOf({ answer: `<p>${longest}a</p>` })).toEqual(["shared.tooLong"]);
  });
});
