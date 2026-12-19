import { FORM_QUESTION_LIMIT, type FormQuestionType } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { useFocusTarget } from "../common/use-focus-target";
import { checksOf, fieldId, fieldKey, type BuilderStep, type Check } from "./checks/checks";
import { isSectioned, newQuestion, questionsOf, type FormDraft } from "./draft/draft";
import {
  addQuestion,
  addSection,
  duplicateQuestion,
  keyForCopy,
  sectionOf,
} from "./draft/draft-edits";
import { useVisits } from "./steps/use-visits";

/** The state of the builder: the draft, where the person is in it, and what is left to finish. */
export function useBuilder(initial: FormDraft, audience: "client" | "team" = "client") {
  const { t } = useTranslation();
  const [draft, update] = useState(initial);
  const [step, setStep] = useState<BuilderStep>(1);
  const [sectionKey, setSectionKey] = useState(initial.sections[0]!.key);
  const [questionKey, setQuestionKey] = useState<string | null>(null);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [tried, setTried] = useState<ReadonlySet<BuilderStep>>(new Set());
  const visits = useVisits();
  const focus = useFocusTarget();

  const checks = checksOf(draft).filter(
    (check) => audience === "client" || check.key !== fieldKey.client,
  );
  // What the person has been told is missing. It stays until fixed, so a step's mark
  // doesn't drop while its field has focus.
  const outstanding = checks.filter(({ key, step: of }) => visits.isVisited(key) || tried.has(of));
  // A field's own message hides while it is being typed in.
  const visible = outstanding.filter(({ key }) => !visits.isFocused(key));
  /** Steps that were checked on moving on and still have something to fix. */
  const failedSteps = [
    ...new Set(checks.filter((check) => tried.has(check.step)).map((check) => check.step)),
  ];
  const section = draft.sections.find(({ key }) => key === sectionKey) ?? draft.sections[0]!;

  /** Closes the open question, which then shows what it is missing. */
  const leaveQuestion = () => {
    if (questionKey) visits.visit(fieldKey.prompt(questionKey), fieldKey.options(questionKey));
    setInsertAt(null);
  };

  const openQuestion = (key: string | null) => {
    leaveQuestion();
    setQuestionKey(key);
    if (!key) return;
    const home = sectionOf(draft, key);
    if (home) setSectionKey(home.key);
    focus(fieldId(fieldKey.prompt(key)));
  };

  const openSection = (key: string) => {
    leaveQuestion();
    setQuestionKey(null);
    setSectionKey(key);
  };

  const goTo = (check: Check) => {
    leaveQuestion();
    setStep(check.step);
    if (check.sectionKey) setSectionKey(check.sectionKey);
    setQuestionKey(check.questionKey ?? null);
    focus(check.fieldId ?? fieldId(fieldKey.questions));
  };

  /** Marks each step before this one that still needs something, and opens the first thing. */
  const stopsBefore = (to: BuilderStep) => {
    const missing = checks.filter((check) => check.step < to);
    if (!missing.length) return false;
    setTried((current) => new Set([...current, ...missing.map((check) => check.step)]));
    goTo(missing[0]!);
    return true;
  };

  /**
   * Going back is free. Moving on checks the steps left behind: each one with
   * something missing is marked, and the first thing missing is opened.
   */
  const goToStep = (to: BuilderStep) => {
    if (to > step && stopsBefore(to)) return;
    leaveQuestion();
    setQuestionKey(null);
    setStep(to);
    window.scrollTo({ top: 0 });
  };

  const isFull = () => {
    if (questionsOf(draft).length < FORM_QUESTION_LIMIT) return false;
    toast.error(t("forms.builder.full", { max: FORM_QUESTION_LIMIT }));
    return true;
  };

  const insertQuestion = (type: FormQuestionType, index: number) => {
    if (isFull()) return;
    const question = newQuestion(type);
    leaveQuestion();
    update(addQuestion(draft, section.key, index, question));
    setQuestionKey(question.key);
    focus(fieldId(fieldKey.prompt(question.key)));
  };

  const duplicate = (key: string) => {
    if (isFull()) return;
    const copy = keyForCopy();
    update(duplicateQuestion(draft, key, copy));
    leaveQuestion();
    setQuestionKey(copy);
    focus(fieldId(fieldKey.prompt(copy)));
  };

  const splitOff = () => {
    const next = addSection(draft, t("forms.builder.firstSection"));
    const added = next.sections.at(-1)!;
    update(next);
    openSection(added.key);
    focus(fieldId(fieldKey.section(added.key)));
  };

  return {
    audience,
    draft,
    update,
    step,
    section,
    questionKey,
    insertAt,
    sectioned: isSectioned(draft),
    checks,
    outstanding,
    failedSteps,
    errorOf: (key: string) => visible.find((check) => check.key === key) ?? null,
    fieldHandlers: visits.handlers,
    visit: visits.visit,
    focus,
    goTo,
    goToStep,
    /** True when nothing is missing; otherwise it shows what is. */
    readyToSend: () => !stopsBefore(3),
    openQuestion,
    openSection,
    insertQuestion,
    duplicate,
    splitOff,
    askWhere: (index: number | null) => {
      leaveQuestion();
      setQuestionKey(null);
      setInsertAt(index);
    },
    stayIn: setSectionKey,
  };
}

export type Builder = ReturnType<typeof useBuilder>;
