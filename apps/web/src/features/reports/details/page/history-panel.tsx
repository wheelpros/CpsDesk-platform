import type { ReportEvent } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { DetailPanel } from "@/shared/ui/detail-panel";

/** What happened to the report, newest first, with the notes its reviews left. */
export function HistoryPanel({ history }: { history: readonly ReportEvent[] }) {
  const { t, i18n } = useTranslation();
  const moment = new Intl.DateTimeFormat(dateLocaleOf(i18n.language), {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <DetailPanel id="report-history" title={t("reports.details.tabs.history")}>
      <ol className="grid gap-4">
        {history.map((event) => (
          <li key={`${event.kind}-${event.at}`} className="grid gap-0.5">
            <span className="text-sm font-bold">
              <Trans
                i18nKey={`reports.history.${event.kind}`}
                values={{ name: event.by ?? t("reports.formerMember"), changes: event.changes }}
                components={{ b: <bdi /> }}
              />
            </span>
            <time dateTime={event.at} className="text-xs text-ink-muted">
              {moment.format(new Date(event.at))}
            </time>
            {event.note && (
              <p className="mt-1.5 rounded-control bg-canvas px-3 py-2.5 text-[13px] whitespace-pre-line">
                <bdi>{event.note}</bdi>
              </p>
            )}
          </li>
        ))}
      </ol>
    </DetailPanel>
  );
}
