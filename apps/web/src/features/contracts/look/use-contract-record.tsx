import type { ContractSummary, MyContractSummary } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionRecord } from "@/shared/ui/collection/collection-record";
import { RecordName, recordNameClassName } from "@/shared/ui/collection/record-name";
import { ContractEnds } from "./contract-ends";
import { ContractProgress } from "./contract-progress";
import { ContractStatusBadge } from "./contract-status-badge";
import { SignaturePage } from "./signature-page";
import { SmallSignaturePage } from "./signature-page-small";
import { useContractTitle } from "./use-contract-title";

interface ContractDetails {
  /** Whose contract it is, for staff. */
  client?: string;
  actions?: ReactNode;
}

/** Draws a contract as a record of the shared list, the same for staff, clients and a client's profile. */
export function useContractRecord() {
  const { t } = useTranslation();
  const titleOf = useContractTitle();
  return (
    contract: ContractSummary | MyContractSummary,
    { client, actions }: ContractDetails = {},
  ): CollectionRecord => {
    const type = t(`contracts.type.${contract.type}`);
    return {
      id: contract.id,
      picture: {
        card: <SignaturePage signedBy={contract.signedBy} />,
        row: <SmallSignaturePage signedBy={contract.signedBy} />,
      },
      name: (
        <Link
          to="/documents/contracts/$id"
          params={{ id: contract.id }}
          className={recordNameClassName}
        >
          <RecordName name={titleOf(contract)} />
        </Link>
      ),
      facts: (
        <>
          <bdi>{client ?? type}</bdi> · <span dir="ltr">{contract.reference}</span>
        </>
      ),
      kind: client ? type : undefined,
      date: <ContractEnds contract={contract} />,
      status: (
        <>
          <ContractProgress contract={contract} />
          <ContractStatusBadge status={contract.status} />
        </>
      ),
      actions,
    };
  };
}
