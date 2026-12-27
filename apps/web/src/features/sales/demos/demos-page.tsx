import { useQuery } from "@tanstack/react-query";
import { DoorOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { DeskTitle } from "../common/desk-title";
import { demoError } from "./demo-error";
import { demosQuery } from "./demos-api";
import { DemosList } from "./list/demos-list";

/** Everyone with a demo of their own, and how each one stands. */
export function DemosPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const demos = useQuery(demosQuery(page));
  const { data } = demos;

  // Deleting the last demo of a page leaves nothing on it.
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  return (
    <>
      <DeskTitle title={t("sales.nav.demos")}>
        {data && t("sales.demos.inUse", { active: data.active, limit: data.limit })}
      </DeskTitle>
      <div aria-busy={demos.isFetching} className="mt-5">
        {demos.isPending && <LoadingRows />}
        {demos.isError && !data && (
          <LoadFailure
            error={demos.error}
            failedMessage={demoError(demos.error, t)}
            onRetry={() => void demos.refetch()}
          />
        )}
        {data?.total === 0 && (
          <EmptyState
            icon={DoorOpen}
            title={t("sales.demos.emptyTitle")}
            body={t("sales.demos.emptyBody")}
          />
        )}
        {data && data.items.length > 0 && <DemosList demos={data.items} />}
      </div>
      {data && (
        <ListPager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
          label={t("sales.nav.demos")}
        />
      )}
    </>
  );
}
