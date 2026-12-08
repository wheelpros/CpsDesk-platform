import type { MyForm } from "@cpsdesk/contracts";
import { useState } from "react";
import { useFocusTarget } from "../common/use-focus-target";
import {
  fitAnswers,
  isFilled,
  isMissing,
  isSectioned,
  questionsOf,
  sectionIndexOf,
  type Answer,
  type Answers,
} from "./answers";
import { missingIn } from "./journey/progress";

export type Stage = "welcome" | "ask" | "review";

export const answerId = (questionId: string) => `answer-${questionId}`;
export const SECTION_HEADING_ID = "answer-section";

interface AnswerProblem {
  questionId: string;
  message: string;
}

/** Where the person is in the form, and what they have answered. */
export function useAnswerFlow(form: MyForm) {
  const [given, setGiven] = useState<Answers>(form.draft);
  const [stage, setStage] = useState<Stage>("welcome");
  const [at, setAt] = useState(0);
  const [problem, setProblem] = useState<AnswerProblem | null>(null);
  const focus = useFocusTarget();

  const questions = questionsOf(form);
  const answers = fitAnswers(questions, given);
  const sectioned = isSectioned(form);
  const count = sectioned ? form.sections.length : questions.length;
  // The author may have shortened the form meanwhile.
  const step = Math.min(at, count - 1);

  const goTo = (next: number) => {
    setStage("ask");
    setAt(next);
    setProblem(null);
    focus(sectioned ? SECTION_HEADING_ID : answerId(questions[next]!.id), "center");
  };

  const goToQuestion = (id: string) => {
    const index = questions.findIndex((question) => question.id === id);
    setStage("ask");
    setAt(sectioned ? sectionIndexOf(form, id) : index);
    setProblem(null);
    focus(answerId(id));
  };

  const review = () => {
    setStage("review");
    setProblem(null);
    window.scrollTo({ top: 0 });
  };

  /** Takes the person to an answer that stops them, and says why. */
  const stopAt = (id: string, message: string) => {
    goToQuestion(id);
    setProblem({ questionId: id, message });
  };

  const next = () => {
    const question = questions[step]!;
    if (!sectioned && isMissing(question, answers))
      return stopAt(question.id, "forms.answer.needed");
    if (step < count - 1) return goTo(step + 1);
    review();
  };

  const back = () => {
    if (stage === "review") return goTo(step);
    if (step > 0) goTo(step - 1);
  };

  /** Starts where the last visit stopped. */
  const begin = () => {
    const open = questions.find(({ id }) => !isFilled(answers[id]));
    if (!open) return review();
    goTo(sectioned ? sectionIndexOf(form, open.id) : questions.indexOf(open));
  };

  return {
    form,
    questions,
    answers,
    sectioned,
    stage,
    step,
    count,
    /** What is wrong with an answer, as a locale key, or null. */
    problemWith: (id: string) => (problem?.questionId === id ? problem.message : null),
    stopAt,
    begin,
    next,
    back,
    goTo,
    goToQuestion,
    /** Goes to the first required answer still missing; false when there is none. */
    demandMissing: () => {
      const [missing] = missingIn(form, answers);
      if (missing) stopAt(missing.id, "forms.answer.needed");
      return Boolean(missing);
    },
    answer: (id: string, value: Answer | undefined) => {
      setProblem(null);
      setGiven(({ [id]: _before, ...others }) =>
        value === undefined ? others : { ...others, [id]: value },
      );
    },
  };
}

export type AnswerFlow = ReturnType<typeof useAnswerFlow>;
