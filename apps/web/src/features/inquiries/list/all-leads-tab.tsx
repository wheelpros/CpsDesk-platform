import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { inquiryPageQuery } from "../inquiries-queries";
import { LeadListBody } from "../leads/lead-list-body";
import { LeadSearch } from "../leads/lead-search";
import { LeadStatusChips } from "../leads/lead-status-chips";
import { useLeadList, type LeadList } from "../leads/use-lead-list";

/** Every lead, newest first, narrowed by inquiry, status and a search. */
export function AllLeadsTab({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const list = useLeadList();
  return (
    <Card aria-labelledby="all-leads">
      <h2 id="all-leads" className="sr-only">
        {t("inquiries.tabs.leads")}
      </h2>
      <div className="grid gap-3 border-b border-line px-4 py-3.5 tablet:px-6">
        <div className="flex flex-wrap gap-2.5">
          <LeadSearch list={list} />
          <InquiryFilter list={list} />
        </div>
        {list.leads.data && (
          <LeadStatusChips
            value={list.status}
            onChange={list.setStatus}
            counts={list.leads.data.counts}
          />
        )}
      </div>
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
      className="font-bold text-ink tablet:w-auto tablet:max-w-64"
    />
  );
}
