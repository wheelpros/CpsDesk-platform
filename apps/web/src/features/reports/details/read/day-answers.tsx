import type { ActivityReport } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { DAY_QUESTIONS } from "../../day/day-values";

const PRIORITY_TONE = { low: "neutral", medium: "warn", high: "danger" } as const;

/** The written answers, with how pressing the challenge is. */
export function DayAnswers({ day }: { day: ActivityReport["endOfDay"] }) {
  const { t } = useTranslation();
  return (
    <dl className="grid gap-4">
      {DAY_QUESTIONS.map((question) => (
        <div key={question} className="grid gap-1">
          <dt className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            {t(`reports.day.${question}`)}
            {question === "challenges" && day.challengePriority && (
              <Badge variant={PRIORITY_TONE[day.challengePriority]} size="sm">
                {t(`reports.details.priority.${day.challengePriority}`)}
              </Badge>
            )}
          </dt>
          <dd className="text-sm whitespace-pre-line">
            {day[question] ? (
              <bdi>{day[question]}</bdi>
            ) : (
              <span className="text-ink-muted">{t("reports.details.noAnswer")}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
