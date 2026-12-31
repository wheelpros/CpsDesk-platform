import { useQuery } from "@tanstack/react-query";
import { Hourglass } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contractPageQuery } from "../data/contracts-queries";
import { ContractEnds } from "../look/contract-ends";
import { ContractNotice } from "./contract-notice";

const ENDING = { status: "ending", sort: "ends" } as const;

/** Signed contracts whose last day is close, for the team to renew or let end. */
export function EndingNotice() {
  const { t } = useTranslation();
  const { data } = useQuery(contractPageQuery({ ...ENDING, page: 1 }));
  if (!data?.total) return null;
  const only = data.total === 1 ? data.items[0] : undefined;
  return (
    <ContractNotice
      icon={Hourglass}
      title={t("contracts.notices.endingTitle")}
      only={only}
      onlyAction={t("contracts.notices.open")}
      onlyDetail={
        only && (
          <>
            {" · "}
            <ContractEnds contract={only} />
          </>
        )
      }
      several={t("contracts.notices.ending", { count: data.total })}
      filter={ENDING}
    />
  );
}
