import type { InquirySummary, LeadStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

type InquiryState = "open" | "ended" | "closed";

/** Taking answers, past its closing day while still set open, or closed by hand. */
export const stateOf = (inquiry: Pick<InquirySummary, "status" | "takingAnswers">): InquiryState =>
  inquiry.takingAnswers ? "open" : inquiry.status === "open" ? "ended" : "closed";

const INQUIRY_TONE = { open: "success", ended: "warn", closed: "neutral" } as const;

export function InquiryStatusBadge({
  inquiry,
  size,
}: {
  inquiry: Pick<InquirySummary, "status" | "takingAnswers">;
  size?: "sm" | "md";
}) {
  const { t } = useTranslation();
  const state = stateOf(inquiry);
  return (
    <Badge variant={INQUIRY_TONE[state]} size={size}>
      {t(`inquiries.state.${state}`)}
    </Badge>
  );
}

const LEAD_TONE = {
  new: "warn",
  contacted: "neutral",
  client: "success",
  archived: "neutral",
} as const satisfies Record<LeadStatus, string>;

export function LeadStatusBadge({ status, size }: { status: LeadStatus; size?: "sm" | "md" }) {
  const { t } = useTranslation();
  return (
    <Badge variant={LEAD_TONE[status]} size={size}>
      {t(`inquiries.leadStatus.${status}`)}
    </Badge>
  );
}
