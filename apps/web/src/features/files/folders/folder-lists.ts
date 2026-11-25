import type { LibraryFolder } from "@cpsdesk/contracts";

const RECENT = 3;
/** Below this the whole list is short enough to need no shortcut. */
const ENOUGH_FOR_RECENT = 6;

/** The folders files were added to last, when there are enough folders for that to help. */
export function recentFolders(folders: readonly LibraryFolder[]): LibraryFolder[] {
  if (folders.length <= ENOUGH_FOR_RECENT) return [];
  return folders
    .filter((folder) => folder.lastFileAt)
    .sort((a, b) => b.lastFileAt!.localeCompare(a.lastFileAt!))
    .slice(0, RECENT);
}

/** Up to four folders a search matches. */
export function matchingFolders(folders: readonly LibraryFolder[], typed: string): LibraryFolder[] {
  const search = typed.trim().toLowerCase();
  if (!search) return [];
  return folders.filter((folder) => folder.name.toLowerCase().includes(search)).slice(0, 4);
}
