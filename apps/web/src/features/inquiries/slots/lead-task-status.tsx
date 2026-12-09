import { SETTABLE_LEAD_STATUSES, type LeadStatus } from "@cpsdesk/contracts";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { inquiriesApi } from "../inquiries-api";
import { INQUIRIES } from "../inquiries-queries";

type SettableStatus = Exclude<LeadStatus, "client">;

interface LeadTaskStatusProps {
  leadId: string;
  /** Full width on a phone card; a fixed width in a row. */
  wide?: boolean;
  /** The list this lead sits in, such as the dashboard's, to refresh after a save. */
  alsoRefresh: QueryKey;
}

/** A new lead on someone's task list: New, Contacted or Archived, saved at once. */
export function LeadTaskStatus({ leadId, wide, alsoRefresh }: LeadTaskStatusProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (status: SettableStatus) => inquiriesApi.setLeadStatus(leadId, status),
    onSuccess: async (lead) => {
      if (lead.status === "archived") toast.warning(t("inquiries.lead.archived"));
      else toast.success(t("inquiries.lead.statusSaved"));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: INQUIRIES }),
        queryClient.invalidateQueries({ queryKey: alsoRefresh }),
      ]);
    },
    onError: (error) => toast.error(errorMessage(error, t, { 409: "inquiries.lead.isClient" })),
  });
  return (
    <Select
      value={save.isPending && save.variables ? save.variables : "new"}
      onValueChange={(next) => next !== "new" && save.mutate(next as SettableStatus)}
      disabled={save.isPending}
    >
      <SelectTrigger
        className={wide ? "h-11 w-full text-[13px]" : "h-8 w-36 text-[13px]"}
        aria-label={t("inquiries.lead.status")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SETTABLE_LEAD_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {t(`inquiries.leadStatus.${status}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
