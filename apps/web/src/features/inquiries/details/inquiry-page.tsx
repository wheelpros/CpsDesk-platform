import { useEffect } from "react";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { inquiriesApi } from "../inquiries-api";
import { toast } from "@/shared/ui/sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { InquiryStatusBadge } from "../common/inquiry-labels";
import { INQUIRIES, inquiryQuery } from "../inquiries-queries";
import { LeadSheet } from "../leads/sheet/lead-sheet";
import { InquiryActions } from "./inquiry-actions";
import { InquiryFacts } from "./inquiry-facts";
import { InquiryLeads } from "./inquiry-leads";

/** One inquiry: its facts and link, then the leads it brought in. A lead opens in a sheet. */
export function InquiryPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/inquiries/$id" });
  const { lead } = useSearch({ from: "/app/inquiries/$id" });
  const navigate = useNavigate({ from: "/inquiries/$id" });
  const inquiry = useQuery(inquiryQuery(id));
  const client = useQueryClient();
  const { mutate: markRead } = useMutation({
    mutationFn: inquiriesApi.markRead,
    onError: (error) => toast.error(errorMessage(error, t)),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
        client.invalidateQueries({ queryKey: [...INQUIRIES, "page"] }),
      ]),
  });
  const loaded = inquiry.isSuccess;
  useEffect(() => {
    if (loaded) markRead(id);
  }, [loaded, id, markRead]);
  const setLead = (next: string | undefined) => void navigate({ search: { lead: next } });

  return (
    <section className="grid gap-4 wide:gap-5.5">
      <PageHeader
        title={inquiry.data?.title ?? t("inquiries.details.title")}
        description={inquiry.data && <InquiryStatusBadge inquiry={inquiry.data} />}
        back={{ to: "/inquiries", label: t("inquiries.back") }}
        actions={inquiry.data && <InquiryActions inquiry={inquiry.data} />}
        className="mb-0"
      />
      {inquiry.isPending && <Skeleton className="h-72 rounded-panel" />}
      {inquiry.isError && <LoadFailure error={inquiry.error} />}
      {inquiry.data && (
        <>
          <InquiryFacts inquiry={inquiry.data} />
          <InquiryLeads inquiry={inquiry.data} onOpen={setLead} />
        </>
      )}
      <LeadSheet leadId={lead} onClose={() => setLead(undefined)} />
    </section>
  );
}
