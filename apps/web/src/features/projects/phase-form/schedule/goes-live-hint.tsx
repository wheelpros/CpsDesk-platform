import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { dateLocaleOf } from "@/shared/lib/dates";
import { browserZone, momentIn, startOfDayIn } from "@/shared/lib/time-zones";

/** Whose midnight a scheduled phase waits for, when it isn't the reader's own. */
export function GoesLiveHint({ day }: { day: string }) {
  const { t, i18n } = useTranslation();
  const { timeZone } = useAgency();
  const locale = dateLocaleOf(i18n.language);
  const start = startOfDayIn(day, timeZone);
  const mine = momentIn(start, browserZone(), locale);
  if (mine === momentIn(start, timeZone, locale)) return null;
  return (
    <span className="mt-1 block">
      {t("projects.phaseForm.goesLive", { zone: isolate(timeZone), mine: isolate(mine) })}
    </span>
  );
}
