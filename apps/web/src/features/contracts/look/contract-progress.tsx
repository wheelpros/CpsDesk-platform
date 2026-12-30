import type { ContractSource, ContractSide } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

interface ContractProgressProps {
  contract: { status: string; source: ContractSource; signedBy: readonly ContractSide[] };
}

/** Beside the status: how many have signed, or that it was signed on paper. */
export function ContractProgress({ contract }: ContractProgressProps) {
  const { t } = useTranslation();
  if (contract.source === "paper") {
    return <span className="text-xs text-ink-muted">{t("contracts.card.onPaper")}</span>;
  }
  if (contract.status !== "waiting") return null;
  return (
    <span className="text-xs text-ink-muted tabular-nums">
      {t("contracts.card.signed", { signed: contract.signedBy.length })}
    </span>
  );
}
