import type { LeadDetail } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { LeadSection } from "./lead-section";

/** Each answer under its question as it was asked, even if the inquiry has changed since. */
export function LeadAnswers({ lead }: { lead: LeadDetail }) {
  const { t, i18n } = useTranslation();
  const list = new Intl.ListFormat(i18n.language, { type: "conjunction" });
  return (
    <LeadSection title={t("inquiries.lead.answers")}>
      {lead.answers.length === 0 && (
        <p className="text-ink-muted">{t("inquiries.lead.noAnswers")}</p>
      )}
      <dl className="grid gap-3.5">
        {lead.answers.map((answer, index) => (
          <div key={index} className="grid gap-1">
            <dt className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-ink-muted">
              <bdi>{answer.prompt}</bdi>
              {answer.removed && (
                <span className="text-[11px] font-normal">
                  {t("inquiries.lead.questionRemoved")}
                </span>
              )}
            </dt>
            <dd className="whitespace-pre-line">
              <bdi>{answer.text ?? list.format(answer.choices ?? [])}</bdi>
            </dd>
          </div>
        ))}
      </dl>
    </LeadSection>
  );
}
