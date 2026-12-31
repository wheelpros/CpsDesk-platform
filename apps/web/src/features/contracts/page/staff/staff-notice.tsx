import type { ContractDetail } from "@cpsdesk/contracts";
import { Hourglass, Lock, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDay } from "@/shared/lib/time/dates";
import { Notice } from "../parts/notice";

/** The one thing the team should know first about a contract, if there is one. */
export function StaffNotice({ contract }: { contract: ContractDetail }) {
  const { t } = useTranslation();
  const formatDay = useFormatDay();
  const { status, changesNote, endsSoon, endsOn, source } = contract;
  if (status === "changes") {
    return (
      <Notice icon={MessageCircle} tone="warn" title={t("contracts.page.changesAsked")}>
        <bdi>{changesNote}</bdi>
      </Notice>
    );
  }
  if (endsSoon && endsOn) {
    return (
      <Notice icon={Hourglass} tone="warn">
        {t("contracts.page.endsSoon", { date: formatDay(endsOn) })}
      </Notice>
    );
  }
  if (status !== "signed" || source === "paper") return null;
  return (
    <Notice icon={Lock} tone="success">
      {t("contracts.page.locked")}
    </Notice>
  );
}
