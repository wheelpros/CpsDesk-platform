import { noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import type { ImageChange } from "@/shared/ui/image-picker";

/* On a teammate's page the cover is one more list of files, holding one at most. */

export const COVER_ID = "cover";

export function coverOf({ add, remove }: FileChanges): ImageChange {
  if (add[0]) return { file: add[0] };
  return remove.length ? { remove: true } : null;
}

export function coverChanges(cover: ImageChange): FileChanges {
  if (!cover) return noFileChanges();
  return "file" in cover ? { add: [cover.file], remove: [] } : { add: [], remove: [COVER_ID] };
}
