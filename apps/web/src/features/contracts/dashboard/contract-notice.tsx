import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AttentionNotice } from "@/shared/ui/attention-notice";
import { Button } from "@/shared/ui/button";
import type { ContractsSearch } from "../list/filters/contracts-search";
import { useContractTitle } from "../look/use-contract-title";

interface ContractNoticeProps {
  icon: LucideIcon;
  title: string;
  /** The contract, when it is only one. The notice then names it and opens it. */
  only: { id: string; title: string } | undefined;
  /** What to do with that one contract. */
  onlyAction: string;
  /** What to add after its title. */
  onlyDetail?: ReactNode;
  /** How many there are, in words. */
  several: string;
  /** Where in the list they are. */
  filter?: ContractsSearch;
}

/** Contracts that wait for someone, on their dashboard. */
export function ContractNotice(props: ContractNoticeProps) {
  const { icon, title, only, onlyAction, onlyDetail, several, filter } = props;
  const { t } = useTranslation();
  const titleOf = useContractTitle();
  return (
    <AttentionNotice
      icon={icon}
      title={title}
      action={
        <Button asChild variant="secondary" size="sm" className="w-full tablet:w-auto">
          {only ? (
            <Link to="/documents/contracts/$id" params={{ id: only.id }}>
              {onlyAction}
            </Link>
          ) : (
            <Link to="/documents" search={{ ...filter, tab: "contracts" }}>
              {t("contracts.notices.seeAll")}
            </Link>
          )}
        </Button>
      }
    >
      {only ? (
        <>
          <bdi>{titleOf(only)}</bdi>
          {onlyDetail}
        </>
      ) : (
        several
      )}
    </AttentionNotice>
  );
}
