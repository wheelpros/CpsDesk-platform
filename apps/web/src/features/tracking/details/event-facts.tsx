import type { AuditEvent } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/time/dates";

/** When it happened, in full, and how, when not in the browser. */
export function EventFacts({ event }: { event: AuditEvent }) {
  const { t, i18n } = useTranslation();
  const when = new Intl.DateTimeFormat(dateLocaleOf(i18n.language), {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(event.createdAt));
  return (
    <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-muted">
      <div className="flex gap-1.5">
        <dt>{t("tracking.when")}:</dt>
        <dd className="font-bold text-ink">
          <time dateTime={event.createdAt}>{when}</time>
        </dd>
      </div>
      {event.via !== "browser" && (
        <div className="flex gap-1.5">
          <dt>{t("tracking.madeThrough")}:</dt>
          <dd className="font-bold text-ink">{t(`tracking.ways.${event.via}`)}</dd>
        </div>
      )}
    </dl>
  );
}
