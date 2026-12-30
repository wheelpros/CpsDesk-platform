import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { useContractTitle } from "../../look/use-contract-title";
import { ContractFacts } from "./contract-facts";
import type { ReadableContract } from "../readable-contract";

interface ContractLayoutProps {
  contract: ReadableContract;
  /** The other side: the client for staff, the agency for a client. */
  counterpart: string;
  actions: ReactNode;
  notice?: ReactNode;
  /** The signatures and details beside the contract. */
  side: ReactNode;
  children: ReactNode;
}

/** A contract's page, laid out the same for both sides. */
export function ContractLayout(props: ContractLayoutProps) {
  const { contract, counterpart, actions, notice, side, children } = props;
  const { t } = useTranslation();
  const titleOf = useContractTitle();
  return (
    <section>
      <PageHeader
        title={titleOf(contract)}
        description={
          <>
            <bdi>{counterpart}</bdi> · <span dir="ltr">{contract.reference}</span>
          </>
        }
        back={{ to: "/documents", search: { tab: "contracts" }, label: t("contracts.backToList") }}
        actions={actions}
      />
      {notice}
      <ContractFacts contract={contract} />
      <div className="grid items-start gap-5.5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-5.5">{children}</div>
        <div className="grid gap-5.5">{side}</div>
      </div>
    </section>
  );
}
