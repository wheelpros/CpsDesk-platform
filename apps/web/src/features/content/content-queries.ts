import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { contentApi, type ContentQuery } from "./content-api";

/** Every content query starts with this key, so one invalidation refreshes them all. */
export const CONTENT = ["content"] as const;

export const contentPageQuery = (query: ContentQuery) =>
  queryOptions({
    queryKey: [...CONTENT, "page", query],
    queryFn: () => contentApi.page(query),
    placeholderData: keepPreviousData,
  });

export const contentOptionsQuery = queryOptions({
  queryKey: [...CONTENT, "options"],
  queryFn: contentApi.options,
});

export const contentTeamOptionsQuery = (clientId: string | null) =>
  queryOptions({
    queryKey: [...CONTENT, "team-options", clientId],
    queryFn: () => contentApi.teamOptions(clientId),
  });

export const postQuery = (id: string) =>
  queryOptions({ queryKey: [...CONTENT, "post", id], queryFn: () => contentApi.get(id) });

export const clientContentQuery = (clientId: string, page: number) =>
  queryOptions({
    queryKey: [...CONTENT, "client", clientId, page],
    queryFn: () => contentApi.clientContent(clientId, page),
    placeholderData: keepPreviousData,
  });
