import { useTranslation } from "react-i18next";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { LeadRows } from "./lead-rows";
import type { LeadList } from "./use-lead-list";

interface LeadListBodyProps {
  list: LeadList;
  showInquiry: boolean;
  onOpen: (id: string) => void;
}

/** The rows, their loading and empty states, and the pager under them. */
export function LeadListBody({ list, showInquiry, onOpen }: LeadListBodyProps) {
  const { t } = useTranslation();
  const { leads } = list;
  const items = leads.data?.items ?? [];
  const none = leads.data && Object.values(leads.data.counts).every((count) => count === 0);
  return (
    <>
      <div aria-busy={leads.isFetching} aria-live="polite">
        {leads.isPending && <LoadingRows />}
        {leads.isError && !leads.data && <LoadFailure error={leads.error} />}
        {leads.data && items.length === 0 && (
          <p className="px-6 py-8 text-center text-ink-muted">
            {t(none && !list.typed ? "inquiries.empty.noLeads" : "inquiries.empty.noLeadsMatch")}
          </p>
        )}
        {items.length > 0 && <LeadRows leads={items} showInquiry={showInquiry} onOpen={onOpen} />}
      </div>
      {leads.data && (
        <ListPager
          page={leads.data.page}
          pageSize={leads.data.pageSize}
          total={leads.data.total}
          onPage={list.setPage}
          label={t("inquiries.leadsPager")}
        />
      )}
    </>
  );
}
