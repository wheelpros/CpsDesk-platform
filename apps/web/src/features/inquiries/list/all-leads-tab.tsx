import { LEAD_STATUSES, type LeadStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { FilterSelect } from "@/shared/ui/filter-select";
import { LeadListBody } from "../leads/lead-list-body";
import { LeadSearch } from "../leads/lead-search";
import { useLeadList } from "../leads/use-lead-list";
import { FilterBar } from "./filter-bar";
import { InquiryFilter } from "./inquiry-filter";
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
              label={t("inquiries.filters.status")}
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
