import type { DemoRequest, DemoRequestStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { StatusMark, type StatusTone } from "../common/status-mark";

const TONES: Record<DemoRequestStatus, StatusTone> = {
  new: "waiting",
  contacted: "moving",
  demo_sent: "good",
  closed: "over",
};

export function RequestStatusMark({ status }: { status: DemoRequestStatus }) {
  const { t } = useTranslation();
  return <StatusMark tone={TONES[status]} label={t(`sales.requests.status.${status}`)} />;
}

/** The kind of company they chose, or that none of them fitted. */
export function useCompanyType() {
  const { t } = useTranslation();
  return ({ businessType }: Pick<DemoRequest, "businessType">) =>
    t(`sales.types.${businessType ?? "other"}`);
}
