import type { LibraryQuery, SharedFilesQuery } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions, type QueryClient } from "@tanstack/react-query";
import { filesApi } from "./files-api";

/** Every files query starts with this key, so any write refreshes them all. */
export const FILES = ["files"] as const;

export const libraryPageQuery = (query: LibraryQuery) =>
  queryOptions({
    queryKey: [...FILES, "library", query],
    queryFn: () => filesApi.page(query),
    placeholderData: keepPreviousData,
  });

export const sharedPageQuery = (query: SharedFilesQuery) =>
  queryOptions({
    queryKey: [...FILES, "shared", query],
    queryFn: () => filesApi.shared(query),
    placeholderData: keepPreviousData,
  });

export const foldersQuery = queryOptions({
  queryKey: [...FILES, "folders"],
  queryFn: filesApi.folders,
});

export const audienceOptionsQuery = queryOptions({
  queryKey: [...FILES, "audience-options"],
  queryFn: filesApi.audienceOptions,
});

export const clientFilesQuery = (clientId: string, page: number) =>
  queryOptions({
    queryKey: [...FILES, "client-profile", clientId, page],
    queryFn: () => filesApi.ofClient(clientId, page),
    placeholderData: keepPreviousData,
  });

/**
 * Reloads every files list. A list still loading for the first time is started
 * again too: left running, it could answer with what was true before the write.
 */
export async function refreshFiles(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries({ queryKey: FILES });
  await queryClient.invalidateQueries({ queryKey: FILES });
}
