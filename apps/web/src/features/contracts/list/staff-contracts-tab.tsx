import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { useCollectionView } from "@/shared/ui/view-switch";
import { ContractMenu } from "../actions/contract-menu";
import { contractPageQuery } from "../data/contracts-queries";
import { useContractRecord } from "../look/use-contract-record";
import { ContractFigures } from "./filters/contract-figures";
import { ContractList } from "./contract-list";
import { contractsQueryOf } from "./filters/contracts-search";
import { ContractsToolbar } from "./filters/contracts-toolbar";
import { NewContractLink } from "./new-contract-link";
import { useContractsSearch } from "./filters/use-contracts-search";

/** Contracts with the clients in this person's reach, and those they are asked to sign. */
export function StaffContractsTab() {
  const { t } = useTranslation();
  const creates = useCan()("contracts.create");
  const state = useContractsSearch();
  const [view, setView] = useCollectionView("cpsdesk.contracts-view");
  const toRecord = useContractRecord();
  const contracts = useQuery(contractPageQuery(contractsQueryOf(state.search)));
  return (
    <>
      <ContractFigures
        counts={contracts.data?.counts}
        chosen={state.search.status}
        onChoose={(status) => state.set({ status })}
      />
      <ContractsToolbar
        side="staff"
        state={state}
        total={contracts.data?.total}
        view={view}
        onView={setView}
      />
      <ContractList
        contracts={contracts}
        toRecord={(contract) =>
          toRecord(contract, {
            client: contract.client.name,
            actions: <ContractMenu contract={contract} />,
          })
        }
        view={view}
        state={state}
        emptyHint={t(creates ? "contracts.empty.creatorHint" : "contracts.empty.staffHint")}
        emptyAction={creates && <NewContractLink />}
      />
    </>
  );
}
