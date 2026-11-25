import type { ClientFormsQuery, FormsQuery, MyFormsQuery } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions, type QueryClient } from "@tanstack/react-query";
import { formsApi, myFormsApi } from "./forms-api";

/** Every forms query starts with this key, so any write refreshes them all. */
const FORMS = ["forms"] as const;

export const formsPageQuery = (query: FormsQuery) =>
  queryOptions({
    queryKey: [...FORMS, "page", query],
    queryFn: () => formsApi.page(query),
    placeholderData: keepPreviousData,
  });

export const formQuery = (id: string) =>
  queryOptions({ queryKey: [...FORMS, "form", id], queryFn: () => formsApi.get(id) });

export const formResponseQuery = (id: string) =>
  queryOptions({ queryKey: [...FORMS, "response", id], queryFn: () => formsApi.response(id) });

export const formClientsQuery = queryOptions({
  queryKey: [...FORMS, "clients"],
  queryFn: formsApi.clients,
});

export const clientFormsQuery = (clientId: string, query: ClientFormsQuery) =>
  queryOptions({
    queryKey: [...FORMS, "client-profile", clientId, query],
    queryFn: () => formsApi.ofClient(clientId, query),
    placeholderData: keepPreviousData,
  });

export const myFormsPageQuery = (query: MyFormsQuery) =>
  queryOptions({
    queryKey: [...FORMS, "mine", query],
    queryFn: () => myFormsApi.page(query),
    placeholderData: keepPreviousData,
  });

/** Never kept once closed: the next visit starts from the answers saved by the last one. */
export const myFormQuery = (id: string) =>
  queryOptions({
    queryKey: [...FORMS, "my-form", id],
    queryFn: () => myFormsApi.get(id),
    gcTime: 0,
  });

/**
 * Reloads every forms query. One still loading for the first time is started
 * again too: left running, it could answer with what was true before the write.
 */
export async function refreshForms(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries({ queryKey: FORMS });
  await queryClient.invalidateQueries({ queryKey: FORMS });
}
