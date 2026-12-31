/* What the API answers about the Files library. Each viewer gets only what they may know. */
import { z } from "zod";
import { pageOf } from "../shared/paging";
import { LIBRARY_KINDS, LIBRARY_STATUSES, LIBRARY_TEAM_ACCESS } from "./limits";

export const libraryKindSchema = z.enum(LIBRARY_KINDS);
export type LibraryKind = z.infer<typeof libraryKindSchema>;

const namedSchema = z.object({ id: z.uuid(), name: z.string() });
export type LibraryName = z.infer<typeof namedSchema>;

const fileFields = {
  id: z.uuid(),
  name: z.string(),
  kind: libraryKindSchema,
  sizeBytes: z.number().int().positive(),
  /** How the file can be looked at without downloading it, if at all. */
  preview: z.enum(["image", "pdf", "text"]).nullable(),
  previewUrl: z.string().nullable(),
  downloadUrl: z.string(),
};

/**
 * A file in a staff member's library. A colleague's file names its owner and
 * nothing else: not its folder, nor who else has it.
 */
export const libraryFileSchema = z.object({
  ...fileFields,
  createdAt: z.iso.datetime({ offset: true }),
  mine: z.boolean(),
  owner: namedSchema,
  folder: namedSchema.nullable(),
  team: z.object({ access: z.enum(LIBRARY_TEAM_ACCESS), people: z.array(namedSchema) }).nullable(),
  clients: z.array(namedSchema),
});
export type LibraryFile = z.infer<typeof libraryFileSchema>;

const kindCountsSchema = z.partialRecord(libraryKindSchema, z.number().int().nonnegative());
export type KindCounts = z.infer<typeof kindCountsSchema>;

const statusCountsSchema = z.record(z.enum(LIBRARY_STATUSES), z.number().int().nonnegative());
export type LibraryStatus = keyof z.infer<typeof statusCountsSchema>;
export type LibraryStatusCounts = z.infer<typeof statusCountsSchema>;

export const libraryPageSchema = pageOf(libraryFileSchema).extend({
  /** Files of each type in the chosen folder, whatever else is filtered. */
  kinds: kindCountsSchema,
  /** The figures over the list, under the same filters whatever status is chosen. */
  counts: statusCountsSchema,
});
export type LibraryPage = z.infer<typeof libraryPageSchema>;

export const libraryFolderSchema = namedSchema.extend({
  files: z.number().int().nonnegative(),
  /** The newest file's date, for the recent folders. */
  lastFileAt: z.iso.datetime({ offset: true }).nullable(),
});
export type LibraryFolder = z.infer<typeof libraryFolderSchema>;
export const libraryFoldersSchema = z.object({ items: z.array(libraryFolderSchema) });
export type LibraryFolders = z.infer<typeof libraryFoldersSchema>;

/** Who a file can be shared with: colleagues with Files access, and clients in reach. */
export const libraryAudienceOptionsSchema = z.object({
  people: z.array(namedSchema.extend({ role: z.string() })),
  clients: z.array(namedSchema),
});
export type LibraryAudienceOptions = z.infer<typeof libraryAudienceOptionsSchema>;

/** A file as the client sees it. No folder, no staff name, no other client. */
export const sharedFileSchema = z.object({
  ...fileFields,
  sharedAt: z.iso.datetime({ offset: true }),
  /** Not opened yet by the person looking. */
  isNew: z.boolean(),
});
export type SharedFile = z.infer<typeof sharedFileSchema>;

export const sharedFilePageSchema = pageOf(sharedFileSchema).extend({ kinds: kindCountsSchema });
export type SharedFilePage = z.infer<typeof sharedFilePageSchema>;

/** A row of a client profile's Files shared. */
export const clientFileSchema = z.object({
  ...fileFields,
  sharedAt: z.iso.datetime({ offset: true }),
  sharedBy: namedSchema,
  canStopSharing: z.boolean(),
});
export type ClientFile = z.infer<typeof clientFileSchema>;
export const clientFilePageSchema = pageOf(clientFileSchema);
export type ClientFilePage = z.infer<typeof clientFilePageSchema>;
