import { activityPage, type ActivityQuery } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { request } from "@/shared/lib/api";
import { useAgency } from "@/shared/agency/agency-context";
import { momentIn } from "@/shared/lib/time/time-zones";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Card } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { ListPager } from "@/shared/ui/list-pager";
import { availabilityQuery } from "../connections-api";
import { ActivityFilters } from "./activity-filters";

function activityUrl(personal: boolean, filters: ActivityQuery) {
  const path = personal ? "/me/connected-apps/activity" : "/audit-events/ai/activity";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
  return path + "?" + params;
}

export function ActivityPanel({ personal = false }: { personal?: boolean }) {
  const { t, i18n } = useTranslation();
  const { timeZone } = useAgency();
  const locale = dateLocaleOf(i18n.language);
  const { id } = useSignedInUser();
  const available = useQuery(availabilityQuery(id));
  const [filters, set] = useState<ActivityQuery>({ page: 1 });
  const url = activityUrl(personal, filters);
  const result = useQuery({
    queryKey: ["ai-activity", id, url],
    queryFn: () => request(activityPage, url),
    enabled: available.data === true,
  });
  if (!available.data) return null;
  const title = t("connectedApps.activity.title");
  const { data } = result;
  return (
    <section className="mt-6 grid gap-3">
      <h2 className="text-lg font-bold">{title}</h2>
      <ActivityFilters
        personal={personal}
        filters={filters}
        change={(patch) => set({ ...filters, ...patch, page: 1 })}
      />
      <Card aria-label={title} aria-busy={result.isFetching}>
        {result.isPending && <LoadingRows />}
        {result.isError && <LoadFailure error={result.error} />}
        {data?.total === 0 && (
          <p className="p-5 text-sm text-ink-muted">{t("connectedApps.activity.empty")}</p>
        )}
        {data && (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm tablet:px-6"
                >
                  <bdi className="font-bold">
                    {row.application ?? t("connectedApps.activity.unknown")}
                  </bdi>
                  {!personal && (
                    <bdi className="break-all">
                      {row.actorName ?? t("connectedApps.activity.unknown")}
                    </bdi>
                  )}
                  <bdi>
                    {row.operation === "unknown"
                      ? t("connectedApps.activity.unknown")
                      : row.operation}
                  </bdi>
                  <span>{t(`connectedApps.activity.${row.outcome}`)}</span>
                  <time className="ms-auto text-ink-muted" dateTime={row.createdAt}>
                    {momentIn(new Date(row.createdAt), timeZone, locale)}
                  </time>
                </li>
              ))}
            </ul>
            <ListPager
              page={data.page}
              total={data.total}
              pageSize={data.pageSize}
              label={title}
              onPage={(page) => set({ ...filters, page })}
            />
          </>
        )}
      </Card>
    </section>
  );
}
