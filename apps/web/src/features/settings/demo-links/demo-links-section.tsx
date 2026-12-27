import { useQuery } from "@tanstack/react-query";
import { DoorOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { demoLinksQuery } from "./demo-links-api";
import { NewLinkButton } from "./form/new-link-button";
import { LinksList } from "./list/links-list";

/** The main demo only: who was given a demo of their own, and how each one stands. */
export function DemoLinksSection() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const links = useQuery(demoLinksQuery(page));
  const { data } = links;

  // Deleting the last demo of a page leaves nothing on it.
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  return (
    <Card aria-labelledby="settings-demo-links" data-clarity-mask="true">
      <CardHeader>
        <div>
          <CardTitle id="settings-demo-links">{t("settings.demoLinks.listTitle")}</CardTitle>
          <CardDescription aria-live="polite">
            {data && t("settings.demoLinks.inUse", { active: data.active, limit: data.limit })}
          </CardDescription>
        </div>
        {data && <NewLinkButton usualDays={data.usualDays} />}
      </CardHeader>
      <div aria-busy={links.isFetching}>
        {links.isPending && <LoadingRows />}
        {links.isError && <LoadFailure error={links.error} onRetry={() => void links.refetch()} />}
        {data?.total === 0 && (
          <EmptyState
            icon={DoorOpen}
            title={t("settings.demoLinks.emptyTitle")}
            body={t("settings.demoLinks.emptyBody")}
          />
        )}
        {data && data.items.length > 0 && (
          <LinksList links={data.items} usualDays={data.usualDays} />
        )}
      </div>
      {data && (
        <ListPager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
          label={t("settings.demoLinks.listTitle")}
        />
      )}
    </Card>
  );
}
