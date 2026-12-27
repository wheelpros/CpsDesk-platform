import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import {
  LIBRARY_AUDIENCE_LIMIT,
  LIBRARY_KINDS,
  LIBRARY_STATUSES,
  LIBRARY_TEAM_ACCESS,
} from "../../library/limits";
import { libraryFileSchema, libraryFolderSchema } from "../../library/replies";
import { folderNameSchema, shareFilesSchema, updateFileSchema } from "../../library/requests";
import { readPage, readPageOf, recordId } from "../paging";

export const fileReads = {
  list_files: "files:read",
  list_file_folders: "files:read",
} as const satisfies Record<string, AccessScope>;
export const fileChanges = {
  create_file_folder: "files:write",
  rename_file_folder: "files:write",
  update_file: "files:write",
  share_files: "files:write",
  stop_sharing_file: "files:write",
  set_file_team_access: "files:write",
} as const satisfies Record<string, AccessScope>;

export const filesInput = z.strictObject({
  page: readPage,
  search: z.string().trim().max(150).optional(),
  kind: z.enum(LIBRARY_KINDS).optional(),
  status: z.enum(LIBRARY_STATUSES).optional(),
  folderId: recordId.optional(),
  clientId: recordId.optional(),
});
/** What a file is and who sees it. Never its content, nor a link to it. */
export const listedFileSchema = libraryFileSchema
  .omit({ preview: true, previewUrl: true, downloadUrl: true })
  .strip();
export const filesOutput = readPageOf(listedFileSchema);
export const fileFoldersInput = z.strictObject({ page: readPage });
export const fileFoldersOutput = readPageOf(libraryFolderSchema);

const target = z.strictObject({ id: recordId });
export const fileChangeInputs = {
  create_file_folder: folderNameSchema.strict(),
  rename_file_folder: folderNameSchema.extend({ id: recordId }).strict(),
  update_file: z.strictObject(updateFileSchema.shape).extend({ id: recordId }),
  share_files: shareFilesSchema.strict(),
  stop_sharing_file: target.extend({ clientId: recordId }),
  set_file_team_access: target.extend({
    access: z.enum(LIBRARY_TEAM_ACCESS),
    userIds: z.array(z.uuid()).max(LIBRARY_AUDIENCE_LIMIT),
  }),
} satisfies Record<keyof typeof fileChanges, z.ZodObject>;
