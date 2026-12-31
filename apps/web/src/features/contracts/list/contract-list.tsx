import type { UseQueryResult } from "@tanstack/react-query";
import { FileSignature } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CollectionEmpty } from "@/shared/ui/collection/collection-empty";
import type { CollectionRecord } from "@/shared/ui/collection/collection-record";
import { CollectionSkeleton } from "@/shared/ui/collection/collection-skeleton";
import { RecordCollection } from "@/shared/ui/collection/record-collection";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import type { CollectionView } from "@/shared/ui/view-switch";
import { isFiltered } from "./filters/contracts-search";
import type { ContractsSearchState } from "./filters/use-contracts-search";

interface ContractPageOf<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface ContractListProps<T> {
  contracts: UseQueryResult<ContractPageOf<T>>;
  toRecord: (contract: T) => CollectionRecord;
  view: CollectionView;
  state: ContractsSearchState;
  /** What an empty list means for this reader, and the way on. */
  emptyHint: string;
  emptyAction?: ReactNode;
}

/** The page of contracts the filters leave, for staff and clients. */
export function ContractList<T>(props: ContractListProps<T>) {
  const { contracts, toRecord, view, state, emptyHint, emptyAction } = props;
  const { t } = useTranslation();
  const { data } = contracts;
  return (
    <>
      <div aria-busy={contracts.isFetching} aria-live="polite">
        {contracts.isPending && <CollectionSkeleton />}
        {contracts.isError && !data && <LoadFailure error={contracts.error} />}
        {data?.items.length === 0 && (
          <CollectionEmpty
            filtered={isFiltered(state.search)}
            onClear={state.clear}
            icon={FileSignature}
            title={t("contracts.empty.title")}
            hint={emptyHint}
            action={emptyAction}
          />
        )}
        {data && data.items.length > 0 && (
          <RecordCollection
            view={view}
            label={t("documents.tabs.contracts")}
            records={data.items.map(toRecord)}
          />
        )}
      </div>
      {data && (
        <div className="mt-4">
          <ListPager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={state.setPage}
            label={t("contracts.pager")}
          />
        </div>
      )}
    </>
  );
}
