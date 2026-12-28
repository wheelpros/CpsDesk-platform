import type { StoredFile } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { UploadTiles, type UploadTilesProps } from "./upload-tiles";

/** Files picked and files taken off, sent once the record itself is saved. */
export interface FileChanges {
  add: File[];
  remove: string[];
}

export const noFileChanges = (): FileChanges => ({ add: [], remove: [] });

export const noChangesTo = <Kind extends string>(kinds: readonly Kind[]) =>
  Object.fromEntries(kinds.map((kind) => [kind, noFileChanges()])) as Record<Kind, FileChanges>;

export const hasFileChanges = (files: Record<string, FileChanges>) =>
  Object.values(files).some(({ add, remove }) => add.length > 0 || remove.length > 0);

/** Whether a list holds anything once its changes are in. */
export const holdsFiles = (existing: readonly { id: string }[], { add, remove }: FileChanges) =>
  add.length > 0 || existing.some((file) => !remove.includes(file.id));

type FilesFieldProps = Pick<
  UploadTilesProps,
  "uploadLabel" | "hint" | "accepts" | "limit" | "disabled"
> & {
  existing: readonly StoredFile[];
  changes: FileChanges;
  onChange: (changes: FileChanges) => void;
};

/** A form's files: what's saved, minus what's taken off, plus what's picked. */
export function FilesField({ existing, changes, onChange, ...tiles }: FilesFieldProps) {
  const { t } = useTranslation();
  const removed = (name: string, next: FileChanges) => {
    onChange(next);
    toast.warning(t("projects.files.fileRemoved", { name: isolate(name) }));
  };
  return (
    <UploadTiles
      {...tiles}
      kept={existing.filter((file) => !changes.remove.includes(file.id))}
      added={changes.add}
      onPick={(files) => onChange({ ...changes, add: [...changes.add, ...files] })}
      onRemoveKept={({ id, name }) =>
        removed(name, { ...changes, remove: [...changes.remove, id] })
      }
      onRemoveAdded={(index) =>
        removed(changes.add[index]?.name ?? "", {
          ...changes,
          add: changes.add.filter((_, i) => i !== index),
        })
      }
    />
  );
}
