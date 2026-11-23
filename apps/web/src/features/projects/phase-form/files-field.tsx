import {
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_BYTES,
  IMAGE_ACCEPT,
  PHASE_FILE_LIMIT,
  type StoredFile,
} from "@cpsdesk/contracts";
import { FileText, Paperclip, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { imageProblem } from "../image-picker";

/** Files picked and files taken off, sent once the phase itself is saved. */
export interface FileChanges {
  add: File[];
  remove: string[];
}

export const noFileChanges = (): FileChanges => ({ add: [], remove: [] });

interface FilesFieldProps {
  title: string;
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

/** Up to five files: what's saved, minus what's taken off, plus what's picked. */
export function FilesField({
  title,
  hint,
  accepts,
  existing,
  changes,
  onChange,
  disabled,
}: FilesFieldProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const kept = existing.filter((file) => !changes.remove.includes(file.id));
  const count = kept.length + changes.add.length;
  const full = count >= PHASE_FILE_LIMIT;

  function pick(files: FileList | null) {
    const picked = Array.from(files ?? []);
    if (input.current) input.current.value = "";
    if (!picked.length) return;
    const room = PHASE_FILE_LIMIT - count;
    const check = accepts === "images" ? imageProblem : documentProblem;
    const why = picked.length > room ? "projects.files.tooMany" : picked.map(check).find(Boolean);
    setProblem(why ?? null);
    if (!why) onChange({ ...changes, add: [...changes.add, ...picked] });
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-ink-muted tabular-nums">
          {t("projects.files.count", { count, max: PHASE_FILE_LIMIT })}
        </span>
        <input
          ref={input}
          id={inputId}
          type="file"
          multiple
          className="sr-only"
          aria-label={t("projects.files.addTo", { list: title })}
          accept={accepts === "images" ? IMAGE_ACCEPT.join(",") : DOCUMENT_ACCEPT.join(",")}
          disabled={disabled || full}
          onChange={(event) => pick(event.target.files)}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || full}
          onClick={() => input.current?.click()}
        >
          <Paperclip aria-hidden />
          {t("projects.files.add")}
        </Button>
      </div>
      {count > 0 && (
        <ul className="grid gap-1.5">
          {kept.map((file) => (
            <FileRow
              key={file.id}
              name={file.name}
              onRemove={() => onChange({ ...changes, remove: [...changes.remove, file.id] })}
            />
          ))}
          {changes.add.map((file, index) => (
            <FileRow
              key={`${file.name}-${index}`}
              name={file.name}
              pending
              onRemove={() =>
                onChange({ ...changes, add: changes.add.filter((_, i) => i !== index) })
              }
            />
          ))}
        </ul>
      )}
      <p
        role={problem ? "alert" : undefined}
        className={problem ? "text-[13px] text-danger" : "text-xs text-ink-muted"}
      >
        {problem ? t(problem, { max: PHASE_FILE_LIMIT }) : hint}
      </p>
    </div>
  );
}

function FileRow({
  name,
  pending,
  onRemove,
}: {
  name: string;
  pending?: boolean;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <li className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[13px]">
      <FileText className="size-4 shrink-0 text-ink-faint" aria-hidden />
      <span className="min-w-0 flex-1 truncate">
        <bdi>{name}</bdi>
      </span>
      {pending && <span className="text-xs text-ink-muted">{t("projects.files.notSaved")}</span>}
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("projects.files.removeNamed", { name })}
        className="grid size-6 place-items-center rounded-full hover:bg-nav-hover"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </li>
  );
}
