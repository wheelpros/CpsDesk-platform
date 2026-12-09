import type { InquiryDetail } from "@cpsdesk/contracts";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { inquiriesApi } from "../inquiries-api";
import { LeadListBody } from "../leads/lead-list-body";
import { LeadSearch } from "../leads/lead-search";
import { LeadStatusChips } from "../leads/lead-status-chips";
import { useLeadList } from "../leads/use-lead-list";

interface InquiryLeadsProps {
  inquiry: InquiryDetail;
  onOpen: (id: string) => void;
}

/** The inquiry's leads by status, with the Excel export of all of them. */
export function InquiryLeads({ inquiry, onOpen }: InquiryLeadsProps) {
  const { t } = useTranslation();
  const list = useLeadList(inquiry.id);
  return (
    <Card aria-labelledby="inquiry-leads">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle id="inquiry-leads" className="flex items-center gap-2">
          {t("inquiries.details.leads")}
          <Badge variant="count" size="sm" className="tabular-nums">
            {inquiry.leadCount}
          </Badge>
        </CardTitle>
        {inquiry.leadCount > 0 && (
          <a
            href={inquiriesApi.exportUrl(inquiry.id)}
            download
            className={buttonVariants({ variant: "secondary" })}
          >
            <Download aria-hidden />
            {t("inquiries.details.export")}
          </a>
        )}
      </CardHeader>
      {inquiry.leadCount > 0 && list.leads.data && (
        <div className="grid gap-3 border-b border-line px-4 pb-3.5 tablet:px-6">
          <LeadSearch list={list} />
          <LeadStatusChips
            value={list.status}
            onChange={list.setStatus}
            counts={list.leads.data.counts}
          />
        </div>
      )}
      <LeadListBody list={list} showInquiry={false} onOpen={onOpen} />
    </Card>
  );
}
