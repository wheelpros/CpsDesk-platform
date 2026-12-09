import { SETTABLE_LEAD_STATUSES, type LeadDetail, type LeadStatus } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Segmented } from "@/shared/ui/segmented";
import { toast } from "@/shared/ui/sonner";
import { LeadStatusBadge } from "../../common/inquiry-labels";
import { inquiriesApi } from "../../inquiries-api";
import { LeadSection } from "./lead-section";
import { useLeadUpdate } from "./use-lead-update";

type SettableStatus = Exclude<LeadStatus, "client">;

/**
 * Who works the lead picks New, Contacted or Archived. Client is reached only
 * through Make client, and stays while that client exists.
 */
export function LeadStatusSection({ lead }: { lead: LeadDetail }) {
  const { t } = useTranslation();
  const updated = useLeadUpdate();
  const change = useMutation({
    mutationFn: (status: SettableStatus) => inquiriesApi.setLeadStatus(lead.id, status),
    onSuccess: async (next) => {
      if (next.status === "archived") toast.warning(t("inquiries.lead.archived"));
      else toast.success(t("inquiries.lead.statusSaved"));
      await updated(next);
    },
    onError: (error) => toast.error(errorMessage(error, t, { 409: "inquiries.lead.isClient" })),
  });

  return (
    <LeadSection title={t("inquiries.lead.status")}>
      {lead.client ? (
        <p className="flex items-center gap-2 text-sm">
          <CircleCheck className="size-4 text-success" aria-hidden />
          <span>
            {t("inquiries.lead.becameClient")} <bdi className="font-bold">{lead.client.name}</bdi>
          </span>
        </p>
      ) : lead.can.work ? (
        <>
          <Segmented<SettableStatus>
            label={t("inquiries.lead.status")}
            hideLabel
            value={lead.status === "client" ? "new" : lead.status}
            options={SETTABLE_LEAD_STATUSES.map((status) => ({
              value: status,
              label: t(`inquiries.leadStatus.${status}`),
            }))}
            onChange={(status) => status !== lead.status && change.mutate(status)}
          />
          <p className="text-xs text-ink-muted">{t("inquiries.lead.clientHint")}</p>
        </>
      ) : (
        <>
          <LeadStatusBadge status={lead.status} />
          <p className="text-xs text-ink-muted">
            {t("inquiries.lead.readOnly")} <bdi>{lead.owner.name}</bdi>
          </p>
        </>
      )}
    </LeadSection>
  );
}
