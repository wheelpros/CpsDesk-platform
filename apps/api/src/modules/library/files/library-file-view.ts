import { fileFields } from "../file-view";
import type { StaffLibraryViewer } from "../library-viewer";
import type { LibraryFileRecord } from "./file-audience.repository";

/** The staff view of a record: a colleague's file names its owner and nothing else. */
export function toLibraryFile(record: LibraryFileRecord, viewer: StaffLibraryViewer) {
  const { file, owner } = record;
  const mine = file.ownerUserId === viewer.id;
  return {
    ...fileFields(file),
    createdAt: file.createdAt.toISOString(),
    mine,
    owner,
    folder: mine ? record.folder : null,
    team: mine ? { access: file.teamAccess, people: record.people } : null,
    clients: mine ? record.clients : [],
  };
}
