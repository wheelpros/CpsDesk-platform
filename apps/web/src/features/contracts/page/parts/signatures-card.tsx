import type { ContractSide } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { useContractMoment } from "../../look/use-contract-moment";
import type { ReadableContract } from "../readable-contract";

interface SignaturesCardProps {
  contract: ReadableContract;
  /** The viewer's own way to sign. */
  children?: ReactNode;
}

const SIDES: readonly ContractSide[] = ["agency", "client"];

/** Who signed and when, and who still has to. */
export function SignaturesCard({ contract, children }: SignaturesCardProps) {
  const { t } = useTranslation();
  const momentOf = useContractMoment();
  const { signatures, signers, firstParty, secondParty } = contract;
  return (
    <DetailPanel id="contract-signatures" title={t("contracts.paper.sections.signatures")}>
      <ul className="grid gap-3.5">
        {SIDES.map((side) => {
          const signature = signatures.find((each) => each.side === side);
          const party = side === "agency" ? firstParty.name : secondParty.name;
          const name = signature?.name ?? signers[side] ?? party;
          return (
            <li key={side} className="flex items-center gap-3">
              <Avatar aria-hidden>
                <AvatarFallback>{name.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="grid min-w-0 text-[13px]">
                <b className="truncate">
                  <bdi>{name}</bdi>
                </b>
                {name !== party && (
                  <span className="truncate text-xs text-ink-muted">
                    <bdi>{party}</bdi>
                  </span>
                )}
                {signature ? (
                  <span className="text-xs">
                    {t("contracts.page.signedOn", { date: momentOf(signature.signedAt) })}
                  </span>
                ) : (
                  <span className="text-xs text-warn">{t("contracts.page.notSigned")}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {children && <div className="mt-4">{children}</div>}
    </DetailPanel>
  );
}
