import { useTranslation } from "react-i18next";
import { useFormatDay } from "@/shared/lib/time/dates";
import { FactTile } from "@/shared/ui/fact-tile";
import { ContractStatusBadge } from "../../look/contract-status-badge";
import type { ReadableContract } from "../readable-contract";

/** Where the contract stands, what it is worth and how long it runs. */
export function ContractFacts({ contract }: { contract: ReadableContract }) {
  const { t } = useTranslation();
  const formatDay = useFormatDay();
  const { status, price, startsOn, endsOn } = contract;
  const day = (value: string | null) => (value ? formatDay(value) : t("contracts.form.notSet"));
  return (
    <dl className="mb-5.5 grid grid-cols-2 gap-3 tablet:grid-cols-4">
      <FactTile label={t("contracts.filters.status")}>
        <ContractStatusBadge status={status} />
      </FactTile>
      <FactTile label={t("contracts.value")}>
        {price ? <bdi className="wrap-anywhere">{price}</bdi> : t("contracts.page.noPrice")}
      </FactTile>
      <FactTile label={t("contracts.startsOn")}>{day(startsOn)}</FactTile>
      <FactTile label={t(status === "ended" ? "contracts.page.endedOn" : "contracts.endsOn")}>
        {day(endsOn)}
      </FactTile>
    </dl>
  );
}
