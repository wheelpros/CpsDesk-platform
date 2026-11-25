import {
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_BYTES,
  IMAGE_ACCEPT,
  PHASE_FILE_LIMIT,
  type StoredFile,
} from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { imageProblem } from "@/features/projects/media/image-picker";
import { FileTiles } from "./file-tiles";

/** Files picked and files taken off, sent once the phase itself is saved. */
export interface FileChanges {
  add: File[];
  remove: string[];
}

export const noFileChanges = (): FileChanges => ({ add: [], remove: [] });

interface FilesFieldProps {
  /** The upload input's name, such as "Add team files". */
  uploadLabel: string;
  hint: string;
  accepts: "documents" | "images";
  existing: readonly StoredFile[];
  changes: FileChanges;
  onChange: (changes: FileChanges) => void;
  disabled?: boolean;
}

function documentProblem(file: File): string | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  if (!(DOCUMENT_ACCEPT as readonly string[]).includes(extension))
    return "projects.files.documentType";
  if (file.size > DOCUMENT_MAX_BYTES) return "projects.files.documentTooBig";
  return null;
}

/** Up to five files as preview cards: what's saved, minus what's taken off, plus what's picked. */
export function FilesField({
  uploadLabel,
  hint,
  accepts,
  existing,
  changes,
  onChange,
  disabled,
}: FilesFieldProps) {
  const { t } = useTranslation();
  const [problem, setProblem] = useState<string | null>(null);
  const kept = existing.filter((file) => !changes.remove.includes(file.id));
  const count = kept.length + changes.add.length;
  const full = count >= PHASE_FILE_LIMIT;

  function pick(files: FileList | null) {
    const picked = Array.from(files ?? []);
    if (!picked.length) return;
    const room = PHASE_FILE_LIMIT - count;
    const check = accepts === "images" ? imageProblem : documentProblem;
    const why = picked.length > room ? "projects.files.tooMany" : picked.map(check).find(Boolean);
    setProblem(why ?? null);
    if (!why) onChange({ ...changes, add: [...changes.add, ...picked] });
  }

  return (
    <div className="grid gap-3">
      <span className="text-xs text-ink-muted tabular-nums">
        {t("projects.files.count", { count, max: PHASE_FILE_LIMIT })}
      </span>
      <FileTiles
        kind={accepts}
        kept={kept}
        added={changes.add}
        onRemoveKept={(id) => onChange({ ...changes, remove: [...changes.remove, id] })}
        onRemoveAdded={(index) =>
          onChange({ ...changes, add: changes.add.filter((_, i) => i !== index) })
        }
        upload={
          full
            ? undefined
            : {
                accept: (accepts === "images" ? IMAGE_ACCEPT : DOCUMENT_ACCEPT).join(","),
                label: uploadLabel,
                hint,
                onPick: pick,
              }
        }
        disabled={disabled}
      />
      {problem && (
        <p role="alert" className="text-[13px] text-danger">
          {t(problem, { max: PHASE_FILE_LIMIT })}
        </p>
      )}
    </div>
  );
}
