import type { FileChanges } from "@/shared/ui/files/files-field";

/** One list of files as it was saved, and how to change it. */
export interface FileList {
  saved: readonly { id: string; name: string }[];
  add: (file: File) => Promise<unknown>;
  remove: (fileId: string) => Promise<unknown>;
}

interface SentFiles<Kind extends string> {
  /** What didn't go through, to try again. */
  left: Record<Kind, FileChanges>;
  failedNames: string[];
}

/** Sends every change to someone's files, and says which didn't go through. */
export async function sendFiles<Kind extends string>(
  changes: Record<Kind, FileChanges>,
  lists: Record<Kind, FileList>,
): Promise<SentFiles<Kind>> {
  const left = { ...changes };
  const failedNames: string[] = [];
  for (const kind of Object.keys(changes) as Kind[]) {
    const { saved, add, remove } = lists[kind];
    left[kind] = {
      remove: await notSent(changes[kind].remove, remove),
      add: await notSent(changes[kind].add, add),
    };
    failedNames.push(
      ...left[kind].remove.map((id) => saved.find((file) => file.id === id)?.name ?? ""),
      ...left[kind].add.map((file) => file.name),
    );
  }
  return { left, failedNames };
}

/** One at a time: the lists have limits, and each reply makes room for the next. */
async function notSent<Item>(items: readonly Item[], send: (item: Item) => Promise<unknown>) {
  const failed: Item[] = [];
  for (const item of items) {
    await send(item).catch(() => failed.push(item));
  }
  return failed;
}

/** Some files weren't updated, so the rest of the part wasn't saved either. */
export class FilesNotSent extends Error {
  constructor(readonly names: readonly string[]) {
    super("Some files were not updated");
  }
}
