import type { ContractsQuery, MyContractsQuery } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions, useQueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { contractsApi, myContractsApi } from "./contracts-api";

/** Every contract query starts with this key, so one invalidation refreshes them all. */
export const CONTRACTS = ["contracts"] as const;

export const contractPageQuery = (query: ContractsQuery) =>
  queryOptions({
    queryKey: [...CONTRACTS, "page", query],
    queryFn: () => contractsApi.page(query),
    placeholderData: keepPreviousData,
  });

export const contractQuery = (id: string) =>
  queryOptions({ queryKey: [...CONTRACTS, "contract", id], queryFn: () => contractsApi.get(id) });

export const contractClientsQuery = (search: string) =>
  queryOptions({
    queryKey: [...CONTRACTS, "clients", search],
    queryFn: () => contractsApi.clients(search),
    placeholderData: keepPreviousData,
  });

export const contractPartiesQuery = (clientId: string) =>
  queryOptions({
    queryKey: [...CONTRACTS, "parties", clientId],
    queryFn: () => contractsApi.parties(clientId),
  });

export const contractSignersQuery = (id: string) =>
  queryOptions({
    queryKey: [...CONTRACTS, "signers", id],
    queryFn: () => contractsApi.signers(id),
  });

export const contractTemplatesQuery = queryOptions({
  queryKey: [...CONTRACTS, "templates"],
  queryFn: contractsApi.templates,
});

export const myContractPageQuery = (query: MyContractsQuery) =>
  queryOptions({
    queryKey: [...CONTRACTS, "mine", query],
    queryFn: () => myContractsApi.page(query),
    placeholderData: keepPreviousData,
  });

export const myContractQuery = (id: string) =>
  queryOptions({
    queryKey: [...CONTRACTS, "my-contract", id],
    queryFn: () => myContractsApi.get(id),
  });

/** After a change that moves a contract along: the lists, the contract and the menu's count. */
export function useRefreshContracts() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CONTRACTS }),
      queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
    ]);
}
