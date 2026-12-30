import type { MyContractSummary } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { Signature } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";
import { SignaturePage } from "../look/signature-page";
import { useContractTitle } from "../look/use-contract-title";

/** A contract waiting for the reader, over their list so it can't be missed. */
export function ToSignCard({ contract }: { contract: MyContractSummary }) {
  const { t } = useTranslation();
  const titleOf = useContractTitle();
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-panel bg-surface p-4 shadow-card dark:border dark:border-line dark:shadow-none tablet:px-6">
      <span className="h-19 w-23 shrink-0 overflow-hidden rounded-control">
        <SignaturePage signedBy={contract.signedBy} />
      </span>
      <div className="grid min-w-52 flex-1 justify-items-start gap-1">
        <Badge variant="warn">
          <Signature aria-hidden />
          {t("contracts.toSign.title")}
        </Badge>
        <h2 className="text-[17px] font-bold">
          <bdi>{titleOf(contract)}</bdi>
        </h2>
        <p className="text-[13px] text-ink-muted">{t("contracts.toSign.body")}</p>
      </div>
      <Link
        to="/documents/contracts/$id"
        params={{ id: contract.id }}
        className={buttonVariants({ className: "max-tablet:w-full" })}
      >
        {t("contracts.toSign.action")}
      </Link>
    </li>
  );
}
