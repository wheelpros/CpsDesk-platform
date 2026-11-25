import type { MyForm } from "@cpsdesk/contracts";
import { isFilled, isMissing, isSectioned, questionsOf, type Answers } from "../answers";

/** One stop on the way: a section of a long form, or a question of a short one. */
export interface Stop {
  name: string;
  done: boolean;
  answered: number;
  total: number;
}

/** Past this many stops the path shows quarters of the way instead. */
const STOP_LIMIT = 8;
export const QUARTERS = [25, 50, 75, 100] as const;

export function stopsOf(form: Pick<MyForm, "sections">, answers: Answers): Stop[] {
  const answeredIn = (questions: readonly { id: string }[]) =>
    questions.filter(({ id }) => isFilled(answers[id])).length;
  if (isSectioned(form)) {
    return form.sections.map(({ title, questions }) => ({
      name: title ?? "",
      done: !questions.some((question) => isMissing(question, answers)),
      answered: answeredIn(questions),
      total: questions.length,
    }));
  }
  return questionsOf(form).map((question) => {
    const answered = answeredIn([question]);
    return { name: question.prompt, done: answered === 1, answered, total: 1 };
  });
}

export const hasQuarters = (stops: readonly Stop[]) => stops.length > STOP_LIMIT;

/** How far along the path its line is filled, from 0 to 100. */
export function reachOf(stops: readonly Stop[]): number {
  if (hasQuarters(stops)) return percentOf(stops);
  const next = stops.findIndex((stop) => !stop.done);
  if (next < 0) return 100;
  const { answered, total } = stops[next]!;
  return Math.round((100 * (next + answered / total)) / stops.length);
}

/** How much of the whole form is answered, from 0 to 100. */
function percentOf(stops: readonly Stop[]): number {
  const answered = stops.reduce((sum, stop) => sum + stop.answered, 0);
  const total = stops.reduce((sum, stop) => sum + stop.total, 0);
  return total ? Math.round((100 * answered) / total) : 0;
}

export const answeredCount = (form: Pick<MyForm, "sections">, answers: Answers) =>
  questionsOf(form).filter(({ id }) => isFilled(answers[id])).length;

export const missingIn = (form: Pick<MyForm, "sections">, answers: Answers) =>
  questionsOf(form).filter((question) => isMissing(question, answers));
