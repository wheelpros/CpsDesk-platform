import type { KindCounts, LibraryFile, LibraryKind, SharedFile } from "@cpsdesk/contracts";
import type { libraryFiles } from "@cpsdesk/db";

export type LibraryFileRow = typeof libraryFiles.$inferSelect;

export interface NamedRow {
  id: string;
  name: string;
}

/** How a file can be looked at in the portal: its picture, its PDF pages or its text. */
export function previewOf(file: LibraryFileRow): LibraryFile["preview"] {
  if (file.previewKey) return "image";
  if (file.contentType === "application/pdf") return "pdf";
  return file.contentType.startsWith("text/") ? "text" : null;
}

/** What every viewer may know about a file they can open. */
export function fileFields(
  file: LibraryFileRow,
): Pick<
  SharedFile,
  "id" | "name" | "kind" | "sizeBytes" | "preview" | "previewUrl" | "downloadUrl"
> {
  const preview = previewOf(file);
  const url = `/api/library/files/${file.id}`;
  return {
    id: file.id,
    name: file.name,
    kind: file.kind,
    sizeBytes: file.sizeBytes,
    preview,
    previewUrl: preview && `${url}/preview?v=${file.sha256.slice(0, 12)}`,
    downloadUrl: `${url}/download`,
  };
}

export function kindCounts(rows: readonly { kind: LibraryKind; n: number }[]): KindCounts {
  return Object.fromEntries(rows.map((row) => [row.kind, row.n]));
}
