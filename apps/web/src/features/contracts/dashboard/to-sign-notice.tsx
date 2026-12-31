import { useQuery } from "@tanstack/react-query";
import { Signature } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useShellCounts } from "@/app/shell/shell-queries";
import { useSignedInUser } from "@/features/auth/use-session";
import { contractPageQuery, myContractPageQuery } from "../data/contracts-queries";
import { ContractNotice } from "./contract-notice";

const WAITING = { page: 1, sort: "newest", status: "waiting" } as const;

/** Contracts waiting for this person's own signature, for staff and clients. */
export function ToSignNotice() {
  const { t } = useTranslation();
  const count = useShellCounts().contracts ?? 0;
  const isClient = useSignedInUser().kind === "client";
  const isOne = count === 1;
  const sentToMe = useQuery({ ...myContractPageQuery(WAITING), enabled: isOne && isClient });
  const ofTheTeam = useQuery({ ...contractPageQuery(WAITING), enabled: isOne && !isClient });
  if (count === 0) return null;
  const only =
    sentToMe.data?.items.find((contract) => contract.toSign) ??
    ofTheTeam.data?.items.find((contract) => contract.can.sign);
  return (
    <ContractNotice
      icon={Signature}
      title={t("contracts.toSign.title")}
      only={isOne ? only : undefined}
      onlyAction={t("contracts.toSign.action")}
      several={t("contracts.notices.toSign", { count })}
    />
  );
}
