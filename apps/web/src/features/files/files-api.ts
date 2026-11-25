import {
  clientFilePageSchema,
  libraryAudienceOptionsSchema,
  libraryFileSchema,
  libraryFolderSchema,
  libraryFoldersSchema,
  libraryPageSchema,
  sharedFilePageSchema,
  type ClientFilePage,
  type FileAudience,
  type LibraryAudienceOptions,
  type LibraryFile,
  type LibraryFolder,
  type LibraryFolders,
  type LibraryPage,
  type LibraryQuery,
  type ShareFiles,
  type SharedFilePage,
  type SharedFilesQuery,
  type UpdateFile,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const nothing = z.null();

/** Only what is set goes in the address. */
function withQuery(path: string, query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(name, String(value));
  }
  return `${path}?${params}`;
}

/** The Files library, staff and client sides. */
export const filesApi = {
  page: (query: LibraryQuery): Promise<LibraryPage> =>
    request(libraryPageSchema, withQuery("/library/files", query)),
  update: (id: string, input: UpdateFile): Promise<LibraryFile> =>
    request(libraryFileSchema, `/library/files/${id}`, send("PATCH", input)),
  remove: (id: string) =>
    request(nothing, `/library/files/${id}`, send("DELETE", { confirm: "DELETE" })),
  setAudience: (id: string, input: FileAudience): Promise<LibraryFile> =>
    request(libraryFileSchema, `/library/files/${id}/audience`, send("PUT", input)),
  share: (input: ShareFiles) => request(nothing, "/library/shares", send("POST", input)),
  stopSharing: (id: string, clientId: string) =>
    request(nothing, `/library/files/${id}/shares/${clientId}`, send("DELETE")),
  audienceOptions: (): Promise<LibraryAudienceOptions> =>
    request(libraryAudienceOptionsSchema, "/library/audience-options"),

  folders: (): Promise<LibraryFolders> => request(libraryFoldersSchema, "/library/folders"),
  createFolder: (name: string): Promise<LibraryFolder> =>
    request(libraryFolderSchema, "/library/folders", send("POST", { name })),
  renameFolder: (id: string, name: string) =>
    request(nothing, `/library/folders/${id}`, send("PATCH", { name })),
  removeFolder: (id: string) => request(nothing, `/library/folders/${id}`, send("DELETE")),

  shared: (query: SharedFilesQuery): Promise<SharedFilePage> =>
    request(sharedFilePageSchema, withQuery("/library/shared", query)),
  markSeen: (id: string) => request(nothing, `/library/shared/${id}/seen`, send("POST")),

  ofClient: (clientId: string, page: number): Promise<ClientFilePage> =>
    request(clientFilePageSchema, withQuery(`/clients/${clientId}/files`, { page })),
};
