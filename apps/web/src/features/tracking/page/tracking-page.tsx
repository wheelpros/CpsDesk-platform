import { ActivityPanel } from "@/features/connected-apps/activity/activity-panel";
import { useQuery } from "@tanstack/react-query";
import type { AuditEvent } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PageHeader } from "@/shared/ui/page-header";
import { EventSheet } from "../details/event-sheet";
import { TrackingToolbar } from "../filters/tracking-toolbar";
import { activeFilters } from "../filters/tracking-search";
import { EventList } from "../list/event-list";
import { EventRow } from "../list/event-row";
import { PhoneEventRow } from "../list/phone-event-row";
import { trackingPageQuery } from "../tracking-queries";
import { TrackingEmpty } from "./tracking-empty";
import { useTrackingSearch } from "./use-tracking-search";

/** Every change in the agency, newest first, in the reader's language. */
export function TrackingPage() {
  const { t } = useTranslation();
  const filters = useTrackingSearch();
  const changes = useQuery(trackingPageQuery(filters.query));
  const data = changes.data;
  const isPhone = useIsPhone();
  const filtered = activeFilters(filters.search) > 0 || Boolean(filters.query.q);
  const [opened, setOpened] = useState<AuditEvent | null>(null);
  const row = (event: AuditEvent) =>
    isPhone ? (
      <PhoneEventRow key={event.id} event={event} onOpen={() => setOpened(event)} />
    ) : (
      <EventRow key={event.id} event={event} />
    );
  return (
    <>
      <PageHeader title={t("tracking.title")} description={t("tracking.subtitle")} />
      <TrackingToolbar
        search={filters.search}
        set={filters.set}
        clear={filters.clear}
        total={data?.total}
      />
      <Card aria-label={t("tracking.listLabel")} aria-busy={changes.isFetching}>
        {changes.isError && !data ? (
          <LoadFailure error={changes.error} />
        ) : !data ? (
          <LoadingRows rows={6} />
        ) : data.items.length === 0 ? (
          <TrackingEmpty onClear={filtered ? filters.clear : undefined} />
        ) : (
          <>
            <EventList events={data.items} row={row} />
            <ListPager
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPage={filters.setPage}
              label={t("tracking.listLabel")}
            />
          </>
        )}
      </Card>
      <ActivityPanel />
      {opened && <EventSheet event={opened} onClose={() => setOpened(null)} />}
    </>
  );
}
