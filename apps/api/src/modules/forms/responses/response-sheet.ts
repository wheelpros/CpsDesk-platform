import { textDirectionOf, type FormAnswer, type Locale } from "@cpsdesk/contracts";
import { listSeparatorOf } from "../../../core/i18n/list-separator";
import type { ReadableResponse } from "./form-responses.repository";

const LABELS: Record<Locale, { question: string; answer: string; section: string; sheet: string }> =
  {
    en: { question: "Question", answer: "Answer", section: "Section", sheet: "Answers" },
    ar: { question: "السؤال", answer: "الإجابة", section: "القسم", sheet: "الإجابات" },
    fr: { question: "Question", answer: "Réponse", section: "Section", sheet: "Réponses" },
    de: { question: "Frage", answer: "Antwort", section: "Abschnitt", sheet: "Antworten" },
    es: { question: "Pregunta", answer: "Respuesta", section: "Sección", sheet: "Respuestas" },
    it: { question: "Domanda", answer: "Risposta", section: "Sezione", sheet: "Risposte" },
  };

/** One answer as a person would write it in a cell. */
function answerText(answer: FormAnswer | undefined, locale: Locale): string {
  if (!answer) return "";
  if (answer.file) return answer.file.name;
  return answer.text ?? (answer.choices ?? []).join(listSeparatorOf(locale));
}

/**
 * The answers as a workbook: a row per question, in the form's order. Every
 * cell is written as text, so an answer that starts with "=" stays an answer.
 */
export async function responseSheet(
  { sections, response }: ReadableResponse,
  locale: Locale,
): Promise<Buffer> {
  // An ES module, which this CommonJS build loads on demand.
  const { default: writeXlsxFile } = await import("write-excel-file/node");
  const label = LABELS[locale];
  const hasSections = sections.length > 1;
  const text = (value: string) => ({ type: String, value, wrap: true });
  const heading = (value: string) => ({ type: String, value, fontWeight: "bold" as const });
  const header = [
    ...(hasSections ? [heading(label.section)] : []),
    heading(label.question),
    heading(label.answer),
  ];
  const rows = sections.flatMap((section) =>
    section.questions.map((question) => {
      const answer = response.answers.find((item) => item.questionId === question.id);
      return [
        ...(hasSections ? [text(section.title ?? "")] : []),
        text(question.prompt),
        text(answerText(answer, locale)),
      ];
    }),
  );
  const columns = [...(hasSections ? [{ width: 24 }] : []), { width: 48 }, { width: 72 }];
  return writeXlsxFile([header, ...rows], {
    columns,
    sheet: label.sheet,
    rightToLeft: textDirectionOf(locale) === "rtl",
  }).toBuffer();
}
