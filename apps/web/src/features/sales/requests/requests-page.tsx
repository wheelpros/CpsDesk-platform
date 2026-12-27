import type { DemoRequest } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useShellCounts } from "@/app/shell/shell-queries";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { DeskTitle } from "../common/desk-title";
import { CreateDemo } from "../demos/create/create-demo";
import { RequestsList } from "./list/requests-list";
import { RequestsToolbar } from "./list/requests-toolbar";
import { RequestPanel } from "./panel/request-panel";
import { requestsQuery } from "./requests-api";
import { useRequestsSearch } from "./use-requests-search";

/** Who asked to see the demo, newest first, and how far the desk is with each of them. */
export function RequestsPage() {
  const { t } = useTranslation();
  const { search, set, setPage } = useRequestsSearch();
  const [open, setOpen] = useState<DemoRequest>();
  const [answering, setAnswering] = useState<DemoRequest>();
  const requests = useQuery(requestsQuery(search));
  const { data } = requests;
  const isEmpty = data?.total === 0;
  const isFiltered = Boolean(search.q || search.status);

  // The last request of the last page can leave it, or an old link can point past the end.
  const isPastEnd = Boolean(data && !requests.isPlaceholderData && !data.items.length && !isEmpty);
  useEffect(() => {
    if (isPastEnd) setPage(Math.ceil(data!.total / data!.pageSize), true);
  });

  return (
    <>
      <DeskTitle title={t("sales.nav.requests")}>
        <Waiting />
      </DeskTitle>
      <RequestsToolbar search={search} set={set} counts={data?.counts} />
      <div aria-busy={requests.isFetching}>
        {(requests.isPending || isPastEnd) && <LoadingRows />}
        {requests.isError && !data && (
          <LoadFailure error={requests.error} onRetry={() => void requests.refetch()} />
        )}
        {isEmpty && isFiltered && (
          <p className="py-10 text-center text-ink-muted">{t("sales.requests.noMatch")}</p>
        )}
        {isEmpty && !isFiltered && (
          <EmptyState
            icon={Inbox}
            title={t("sales.requests.emptyTitle")}
            body={t("sales.requests.emptyBody")}
          />
        )}
        {data && data.items.length > 0 && (
          <RequestsList requests={data.items} onOpen={setOpen} onCreate={setAnswering} />
        )}
      </div>
      {data && (
        <ListPager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
          label={t("sales.nav.requests")}
        />
      )}
      {answering && <CreateDemo request={answering} onClose={() => setAnswering(undefined)} />}
      {open && (
        <RequestPanel request={open} onChange={setOpen} onClose={() => setOpen(undefined)} />
      )}
    </>
  );
}

function Waiting() {
  const { t } = useTranslation();
  const { demoRequests: count } = useShellCounts();
  if (count === undefined) return null;
  return t("sales.requests.waiting", { count });
}
