import { TZDate } from "@date-fns/tz";
import type { LeadStatus, Locale } from "@cpsdesk/contracts";
import type { ExportedAnswer, InquiryLeads } from "./lead-export.repository";

interface SheetLabels {
  sheet: string;
  fixed: string[];
  removed: string;
  status: Record<LeadStatus, string>;
}

const LABELS: Record<Locale, SheetLabels> = {
  en: {
    sheet: "Leads",
    fixed: ["Name", "Email", "Phone", "Status", "Submitted"],
    removed: "Removed questions",
    status: { new: "New", contacted: "Contacted", client: "Client", archived: "Archived" },
  },
  ar: {
    sheet: "العملاء المحتملون",
    fixed: ["الاسم", "البريد الإلكتروني", "الهاتف", "الحالة", "تاريخ الإرسال"],
    removed: "أسئلة محذوفة",
    status: { new: "جديد", contacted: "تم التواصل", client: "عميل", archived: "مؤرشف" },
  },
};

const LIST_SEPARATOR: Record<Locale, string> = { en: ", ", ar: "، " };

const answerText = (answer: ExportedAnswer | undefined, locale: Locale) =>
  answer ? (answer.text ?? (answer.choices ?? []).join(LIST_SEPARATOR[locale])) : "";

/** The agency's own clock, to the minute: "2026-12-08 14:05". */
const localTime = (at: Date, timeZone: string) =>
  new TZDate(at.getTime(), timeZone).toISOString().slice(0, 16).replace("T", " ");

/**
 * A row per lead, a column per question the inquiry asks today. Answers to
 * questions since removed share one last column, each under its old prompt.
 */
export function leadRows(
  { questions, leads }: InquiryLeads,
  locale: Locale,
  timeZone: string,
): string[][] {
  const label = LABELS[locale];
  const asked = new Set(questions.map((question) => question.id));
  const removedOf = (answers: ExportedAnswer[]) =>
    answers.filter((answer) => !answer.questionId || !asked.has(answer.questionId));
  const hasRemoved = leads.some((lead) => removedOf(lead.answers).length > 0);
  const header = [
    ...label.fixed,
    ...questions.map((question) => question.prompt),
    ...(hasRemoved ? [label.removed] : []),
  ];
  const rows = leads.map((lead) => [
    lead.name,
    lead.email ?? "",
    lead.phone ?? "",
    label.status[lead.status],
    localTime(lead.submittedAt, timeZone),
    ...questions.map((question) =>
      answerText(
        lead.answers.find((answer) => answer.questionId === question.id),
        locale,
      ),
    ),
    ...(hasRemoved
      ? [
          removedOf(lead.answers)
            .map((answer) => `${answer.prompt}: ${answerText(answer, locale)}`)
            .join("\n"),
        ]
      : []),
  ]);
  return [header, ...rows];
}

/** The rows as a workbook. Every cell is text, so an answer that starts with "=" stays an answer. */
export async function leadSheet(
  data: InquiryLeads,
  locale: Locale,
  timeZone: string,
): Promise<Buffer> {
  // An ES module, which this CommonJS build loads on demand.
  const { default: writeXlsxFile } = await import("write-excel-file/node");
  const [header, ...rows] = leadRows(data, locale, timeZone);
  const cells = [
    header!.map((value) => ({ type: String, value, fontWeight: "bold" as const })),
    ...rows.map((row) => row.map((value) => ({ type: String, value, wrap: true }))),
  ];
  return writeXlsxFile(cells, {
    columns: header!.map((_, index) => ({ width: index < 5 ? 24 : 40 })),
    sheet: LABELS[locale].sheet,
    rightToLeft: locale === "ar",
  }).toBuffer();
}
