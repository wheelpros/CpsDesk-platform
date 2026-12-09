import { LEAD_STATUSES, type LeadStatus } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { FilterSelect } from "@/shared/ui/filter-select";
import { inquiryPageQuery } from "../inquiries-queries";
import { LeadListBody } from "../leads/lead-list-body";
import { LeadSearch } from "../leads/lead-search";
import { useLeadList, type LeadList } from "../leads/use-lead-list";
import { FilterBar } from "./filter-bar";
import { OwnerFilter } from "./owner-filter";

interface AllLeadsTabProps {
  onOpen: (id: string) => void;
  /** The status the list starts on, such as New from the figure above it. */
  initialStatus?: LeadStatus;
}

/** Every lead, newest first, narrowed by status, inquiry, owner and a search. */
export function AllLeadsTab({ onOpen, initialStatus }: AllLeadsTabProps) {
  const { t } = useTranslation();
  const list = useLeadList(undefined, initialStatus ?? null);
  const counts = list.leads.data?.counts;
  return (
    <Card aria-labelledby="all-leads">
      <h2 id="all-leads" className="sr-only">
        {t("inquiries.tabs.leads")}
      </h2>
      <FilterBar
        isFiltered={list.isFiltered}
        onClear={list.clear}
        search={<LeadSearch list={list} />}
        filters={
          <>
            <FilterSelect
              label={t("inquiries.filters.leadStatus")}
              allLabel={t("inquiries.leadStatus.all")}
              value={list.status}
              onChange={list.setStatus}
              options={LEAD_STATUSES.map((status) => ({
                value: status,
                label: t(`inquiries.leadStatus.${status}`),
                count: counts?.[status],
              }))}
            />
            <InquiryFilter list={list} />
            <OwnerFilter value={list.owner} onChange={list.setOwner} />
          </>
        }
      />
      <LeadListBody list={list} showInquiry onOpen={onOpen} />
    </Card>
  );
}

/** Inquiries are looked up on the server as the person types, since there may be many. */
function InquiryFilter({ list }: { list: LeadList }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const q = useDebouncedValue(typed.trim());
  const found = useQuery({ ...inquiryPageQuery({ page: 1, q: q || undefined }), enabled: open });
  const [chosenTitle, setChosenTitle] = useState<string | null>(null);
  return (
    <Combobox
      label={t("inquiries.filters.inquiry")}
      placeholder={(list.inquiry && chosenTitle) || t("inquiries.filters.inquiry")}
      searchPlaceholder={t("inquiries.filters.searchInquiries")}
      emptyText={t("inquiries.filters.noInquiries")}
      remoteSearch={{ value: typed, onChange: setTyped }}
      onOpenChange={setOpen}
      options={[
        { value: "", label: t("inquiries.filters.anyInquiry") },
        ...(found.data?.items ?? []).map((item) => ({ value: item.id, label: item.title })),
      ]}
      onSelect={(option) => {
        setChosenTitle(option.value ? option.label : null);
        list.setInquiry(option.value || null);
      }}
      className="min-w-0 flex-1 font-bold text-ink tablet:w-auto tablet:max-w-64 tablet:flex-none"
    />
  );
}
