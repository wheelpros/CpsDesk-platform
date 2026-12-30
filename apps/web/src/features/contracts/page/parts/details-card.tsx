import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { languageOption } from "@/shared/preferences/language-options";
import { DetailFact, DetailPanel } from "@/shared/ui/detail-panel";
import type { ReadableContract } from "../readable-contract";

interface DetailsCardProps {
  contract: ReadableContract;
  /** What only the team knows, such as who wrote it. */
  children?: ReactNode;
}

export function DetailsCard({ contract, children }: DetailsCardProps) {
  const { t } = useTranslation();
  return (
    <DetailPanel id="contract-details" title={t("contracts.page.details")}>
      <dl className="grid gap-3.5 text-sm">
        <DetailFact label={t("contracts.filters.type")}>
          {t(`contracts.type.${contract.type}`)}
        </DetailFact>
        {contract.source === "written" && (
          <DetailFact label={t("contracts.language")}>
            {languageOption(contract.language).name}
          </DetailFact>
        )}
        {children}
      </dl>
    </DetailPanel>
  );
}
