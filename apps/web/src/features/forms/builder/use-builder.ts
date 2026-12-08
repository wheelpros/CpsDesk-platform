import { FORM_QUESTION_LIMIT, type FormQuestionType } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { useFocusTarget } from "../common/use-focus-target";
import {
  checksOf,
  fieldId,
  fieldKey,
  readiness,
  type BuilderStep,
  type Check,
} from "./checks/checks";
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
export function useBuilder(initial: FormDraft) {
  const { t } = useTranslation();
  const [draft, update] = useState(initial);
  const [step, setStep] = useState<BuilderStep>(1);
  const [sectionKey, setSectionKey] = useState(initial.sections[0]!.key);
  const [questionKey, setQuestionKey] = useState<string | null>(null);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [tried, setTried] = useState<ReadonlySet<BuilderStep>>(new Set());
  const visits = useVisits();
  const focus = useFocusTarget();

  const checks = checksOf(draft);
  // What the person has been told is missing. It stays until fixed, so counters and the
  // fix bar don't drop it while its field has focus.
  const outstanding = checks.filter(({ key, step: of }) => visits.isVisited(key) || tried.has(of));
  // A field's own message hides while it is being typed in.
  const visible = outstanding.filter(({ key }) => !visits.isFocused(key));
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

  /** Moves to a step, or to the first thing an earlier step still needs. */
  const goToStep = (to: BuilderStep) => {
    const missing = checks.find((check) => check.step < to);
    if (missing) {
      setTried((current) => new Set([...current, missing.step]));
      return goTo(missing);
    }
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
    draft,
    update,
    step,
    section,
    questionKey,
    insertAt,
    sectioned: isSectioned(draft),
    checks,
    outstanding,
    readiness: readiness(draft, checks),
    errorOf: (key: string) => visible.find((check) => check.key === key) ?? null,
    isDone: (key: string) => !checks.some((check) => check.key === key),
    fieldHandlers: visits.handlers,
    visit: visits.visit,
    focus,
    goTo,
    goToStep,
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
