import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNow } from "@/shared/calendar/use-now";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { momentIn } from "@/shared/lib/time/time-zones";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { timeZoneQuery } from "./time-zone-api";
import { TimeZoneForm } from "./time-zone-form";

/** Which zone the agency's day follows, and the time there now. */
export function TimeZoneCard() {
  const { t } = useTranslation();
  const zone = useQuery(timeZoneQuery);
  return (
    <Card aria-labelledby="settings-time-zone">
      <CardHeader>
        <div>
          <CardTitle id="settings-time-zone">{t("settings.timeZone.title")}</CardTitle>
          <CardDescription>{t("settings.timeZone.description")}</CardDescription>
        </div>
      </CardHeader>
      <div className="grid gap-4 px-4 py-5 tablet:px-6">
        {zone.isPending && <Skeleton className="h-24" />}
        {zone.isError && <LoadFailure error={zone.error} />}
        {zone.data && (
          <>
            <CurrentZone timeZone={zone.data.timeZone} />
            <TimeZoneForm key={zone.data.timeZone} saved={zone.data.timeZone} />
          </>
        )}
      </div>
    </Card>
  );
}

function CurrentZone({ timeZone }: { timeZone: string }) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  return (
    <dl className="grid gap-0.5">
      <dt className="text-xs text-ink-muted">{t("settings.timeZone.current")}</dt>
      <dd className="flex flex-wrap gap-x-2 text-[15px] font-bold">
        <span dir="ltr">{timeZone}</span>
        <bdi className="font-normal text-ink-muted">
          {momentIn(now, timeZone, dateLocaleOf(i18n.language))}
        </bdi>
      </dd>
    </dl>
  );
}
