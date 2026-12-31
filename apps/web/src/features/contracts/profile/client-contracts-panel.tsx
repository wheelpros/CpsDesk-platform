import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { RecordCollection } from "@/shared/ui/collection/record-collection";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { ContractMenu } from "../actions/contract-menu";
import { contractPageQuery } from "../data/contracts-queries";
import { NewContractLink } from "../list/new-contract-link";
import { useContractRecord } from "../look/use-contract-record";

/** A client profile's contracts, with a new one for them a press away. */
export function ClientContractsPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const can = useCan();
  const [page, setPage] = useState(1);
  const toRecord = useContractRecord();
  const contracts = useQuery({
    ...contractPageQuery({ page, client: clientId, sort: "newest" }),
    enabled: can("pages.files"),
  });
  if (!can("pages.files")) return null;
  const { data } = contracts;
  return (
    <Card aria-labelledby="client-contracts-title" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-contracts-title">{t("documents.tabs.contracts")}</CardTitle>
          <CardDescription>{t("contracts.profile.hint")}</CardDescription>
        </div>
        {can("contracts.create") && (
          <CardAction>
            <NewContractLink clientId={clientId} />
          </CardAction>
        )}
      </CardHeader>
      <div className="px-4 py-4 tablet:px-6">
        {contracts.isPending && <Skeleton className="h-24" />}
        {contracts.isError && !data && <LoadFailure error={contracts.error} />}
        {data?.items.length === 0 && (
          <p className="text-[13px] text-ink-muted">{t("contracts.profile.none")}</p>
        )}
        {data && data.items.length > 0 && (
          <RecordCollection
            view="list"
            label={t("documents.tabs.contracts")}
            records={data.items.map((contract) =>
              toRecord(contract, { actions: <ContractMenu contract={contract} /> }),
            )}
          />
        )}
      </div>
      {data && (
        <ListPager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
          label={t("contracts.pager")}
        />
      )}
    </Card>
  );
}
