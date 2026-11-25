/* What people send about the Files library. */
import { z } from "zod";
import {
  LIBRARY_AUDIENCE_LIMIT,
  LIBRARY_FILE_NAME_MAX_LENGTH,
  LIBRARY_FOLDER_NAME_MAX_LENGTH,
  LIBRARY_KINDS,
  LIBRARY_SORTS,
  LIBRARY_STATUSES,
  LIBRARY_TEAM_ACCESS,
  LIBRARY_UPLOAD_LIMIT,
} from "./limits";

const listFields = {
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  q: z.string().trim().max(150).optional(),
  kind: z.enum(LIBRARY_KINDS).optional().catch(undefined),
  sort: z.enum(LIBRARY_SORTS).catch("newest"),
};

/** The staff list. A malformed filter is no filter. */
export const libraryQuerySchema = z.object({
  ...listFields,
  folder: z.uuid().optional().catch(undefined),
  status: z.enum(LIBRARY_STATUSES).optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
});
export type LibraryQuery = z.infer<typeof libraryQuerySchema>;

/** The client's list of what was shared with them. */
export const sharedFilesQuerySchema = z.object({
  ...listFields,
  status: z.enum(["new"]).optional().catch(undefined),
});
export type SharedFilesQuery = z.infer<typeof sharedFilesQuerySchema>;

export const folderNameSchema = z.object({
  name: z.string().trim().min(1).max(LIBRARY_FOLDER_NAME_MAX_LENGTH),
});
export type FolderName = z.infer<typeof folderNameSchema>;

const ids = z.array(z.uuid()).max(LIBRARY_AUDIENCE_LIMIT);

/** Who on the team sees a file. Names are only for "people". */
export const teamAudienceSchema = z
  .object({ access: z.enum(LIBRARY_TEAM_ACCESS), userIds: ids })
  .refine((team) => (team.access === "people") === team.userIds.length > 0, {
    message: "Choose people for this, and only for this",
    path: ["userIds"],
  });
export type TeamAudience = z.infer<typeof teamAudienceSchema>;

/** Sent as JSON in the upload form's "options" field, before the file. */
export const uploadOptionsSchema = z.object({
  folderId: z.uuid().nullable(),
  team: teamAudienceSchema,
});
export type UploadOptions = z.infer<typeof uploadOptionsSchema>;

/** Everyone who should see the file from now on: the team's part and the clients'. */
export const fileAudienceSchema = z.object({ team: teamAudienceSchema, clientIds: ids });
export type FileAudience = z.infer<typeof fileAudienceSchema>;

/** Shares several just-uploaded files at once, so a client gets one email for them all. */
export const shareFilesSchema = z.object({
  fileIds: z.array(z.uuid()).min(1).max(LIBRARY_UPLOAD_LIMIT),
  clientIds: ids.min(1),
});
export type ShareFiles = z.infer<typeof shareFilesSchema>;

export const updateFileSchema = z
  .object({
    name: z.string().trim().min(1).max(LIBRARY_FILE_NAME_MAX_LENGTH).optional(),
    folderId: z.uuid().nullable().optional(),
  })
  .refine((value) => value.name !== undefined || value.folderId !== undefined, {
    message: "Nothing to change",
  });
export type UpdateFile = z.infer<typeof updateFileSchema>;
