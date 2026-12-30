import type { ContractSummary } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useFormatDay } from "@/shared/lib/time/dates";

type Ending = Pick<ContractSummary, "endsOn" | "endsSoon"> & { status: string };

/** When it ends or ended, marked while the last day is close. */
export function ContractEnds({ contract }: { contract: Ending }) {
  const { t } = useTranslation();
  const formatDay = useFormatDay();
  const { endsOn, endsSoon, status } = contract;
  if (!endsOn) return <span>{t("contracts.card.noEnd")}</span>;
  const text = status === "ended" ? "contracts.card.ended" : "contracts.card.ends";
  return (
    <span className={cn(endsSoon && "font-bold text-warn")}>
      {t(text, { date: formatDay(endsOn) })}
    </span>
  );
}
