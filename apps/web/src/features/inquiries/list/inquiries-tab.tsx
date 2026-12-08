import type { InquiryStatus } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { inquiryPageQuery } from "../inquiries-queries";
import { InquiryTable } from "./inquiry-table";

interface Filters {
  status: InquiryStatus | null;
  owner: string | null;
}

const NO_FILTERS: Filters = { status: null, owner: null };

/** The inquiries, ten a page, found by title or reference and narrowed by status and owner. */
export function InquiriesTab() {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(typed.trim());
  const inquiries = useQuery(
    inquiryPageQuery({
      page,
      q: q || undefined,
      status: filters.status ?? undefined,
      owner: filters.owner ?? undefined,
    }),
  );
  const filter = (change: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...change }));
    setPage(1);
  };
  const clear = () => {
    setTyped("");
    setFilters(NO_FILTERS);
    setPage(1);
  };
  const owners = inquiries.data?.owners ?? [];
  const isFiltered = Boolean(q || filters.status || filters.owner);
  const items = inquiries.data?.items ?? [];

  return (
    <Card aria-labelledby="inquiries-list">
      <h2 id="inquiries-list" className="sr-only">
        {t("inquiries.tabs.inquiries")}
      </h2>
      <div className="flex flex-wrap gap-2.5 border-b border-line px-4 py-3.5 tablet:px-6">
        <Input
          type="search"
          icon={Search}
          dir="auto"
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setPage(1);
          }}
          placeholder={t("inquiries.search")}
          aria-label={t("inquiries.search")}
          className="min-w-52 flex-1"
        />
        <FilterSelect
          label={t("inquiries.filters.status")}
          allLabel={t("inquiries.filters.anyStatus")}
          value={filters.status}
          onChange={(status) => filter({ status })}
          options={[
            { value: "open", label: t("inquiries.filters.open") },
            { value: "closed", label: t("inquiries.filters.closed") },
          ]}
        />
        <Combobox
          label={t("inquiries.filters.owner")}
          placeholder={
            owners.find((owner) => owner.id === filters.owner)?.name ?? t("inquiries.filters.owner")
          }
          searchPlaceholder={t("inquiries.filters.searchPeople")}
          emptyText={t("inquiries.filters.noPeople")}
          options={[
            { value: "", label: t("inquiries.filters.anyOwner") },
            ...owners.map((owner) => ({ value: owner.id, label: owner.name })),
          ]}
          onSelect={(option) => filter({ owner: option.value || null })}
          className="font-bold text-ink tablet:w-auto tablet:max-w-56"
        />
      </div>
      <div aria-busy={inquiries.isFetching} aria-live="polite">
        {inquiries.isPending && <LoadingRows />}
        {inquiries.isError && !inquiries.data && <LoadFailure error={inquiries.error} />}
        {inquiries.data && items.length === 0 && (
          <EmptyInquiries filtered={isFiltered} onClear={clear} />
        )}
        {items.length > 0 && <InquiryTable inquiries={items} />}
      </div>
      {inquiries.data && (
        <ListPager
          page={inquiries.data.page}
          pageSize={inquiries.data.pageSize}
          total={inquiries.data.total}
          onPage={setPage}
          label={t("inquiries.pager")}
        />
      )}
    </Card>
  );
}

function EmptyInquiries({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  const { t } = useTranslation();
  if (!filtered) {
    return (
      <div className="grid justify-items-center gap-1.5 px-6 py-10 text-center">
        <p className="font-bold">{t("inquiries.empty.title")}</p>
        <p className="text-ink-muted">{t("inquiries.empty.body")}</p>
      </div>
    );
  }
  return (
    <p className="flex flex-wrap items-center justify-center gap-2 px-6 py-8 text-ink-muted">
      {t("inquiries.empty.noMatch")}
      <Button variant="ghost" size="sm" onClick={onClear}>
        {t("inquiries.filters.clear")}
      </Button>
    </p>
  );
}
