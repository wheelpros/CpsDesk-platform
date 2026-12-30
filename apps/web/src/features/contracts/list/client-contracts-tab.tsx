import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useCollectionView } from "@/shared/ui/view-switch";
import { myContractPageQuery } from "../data/contracts-queries";
import { useContractRecord } from "../look/use-contract-record";
import { ContractList } from "./contract-list";
import { contractsQueryOf } from "./filters/contracts-search";
import { ContractsToolbar } from "./filters/contracts-toolbar";
import { ToSignCard } from "./to-sign-card";
import { useContractsSearch } from "./filters/use-contracts-search";

/** The contracts sent to this client's company, the ones to sign first. */
export function ClientContractsTab() {
  const { t } = useTranslation();
  const state = useContractsSearch();
  const [view, setView] = useCollectionView("cpsdesk.contracts-view");
  const toRecord = useContractRecord();
  const { page, q, type, sort, status } = contractsQueryOf(state.search);
  const contracts = useQuery(
    myContractPageQuery({ page, q, type, sort, status: status === "draft" ? undefined : status }),
  );
  const waiting = useQuery(myContractPageQuery({ page: 1, sort: "newest", status: "waiting" }));
  const toSign = waiting.data?.items.filter((contract) => contract.toSign) ?? [];
  return (
    <>
      {toSign.length > 0 && (
        <ul aria-label={t("contracts.toSign.label")} className="mb-5 grid gap-3">
          {toSign.map((contract) => (
            <ToSignCard key={contract.id} contract={contract} />
          ))}
        </ul>
      )}
      <ContractsToolbar
        side="client"
        state={state}
        total={contracts.data?.total}
        view={view}
        onView={setView}
      />
      <ContractList
        contracts={contracts}
        toRecord={(contract) => toRecord(contract)}
        view={view}
        state={state}
        emptyHint={t("contracts.empty.clientHint")}
      />
    </>
  );
}
