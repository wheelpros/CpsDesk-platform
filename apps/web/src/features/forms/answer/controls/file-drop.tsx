import { FORM_FILE_MAX_BYTES, LIBRARY_ACCEPT } from "@cpsdesk/contracts";
import { FileText, Upload, X } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { sizeOf } from "@/shared/ui/file-list";
import { answerId } from "../use-answer-flow";
import type { AnswerControlProps } from "./answer-control";
import { noteIdOf } from "./answer-note";

const REASONS: Record<string, string> = {
  "file-too-large": "forms.answer.fileTooBig",
  "file-invalid-type": "forms.answer.fileType",
};

/** One file, chosen or dropped. It is uploaded when the answers are sent. */
export function FileDrop({
  question,
  value,
  onChange,
  onProblem,
  labelledBy,
  size,
}: AnswerControlProps) {
  const { t } = useTranslation();
  const file = value instanceof File ? value : null;
  const id = answerId(question.id);
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    multiple: false,
    noClick: true,
    noKeyboard: true,
    accept: LIBRARY_ACCEPT,
    maxSize: FORM_FILE_MAX_BYTES,
    minSize: 1,
    onDropAccepted: ([accepted]) => onChange(accepted),
    onDropRejected: ([rejected]) =>
      onProblem(t(REASONS[rejected?.errors[0]?.code ?? ""] ?? "forms.answer.fileBad")),
  });
  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-control bg-brand-soft text-(--tint)">
          <FileText className="size-5" aria-hidden />
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="truncate font-bold">
            <bdi>{file.name}</bdi>
          </span>
          <span className="text-[13px] text-ink/80">
            {sizeOf(file.size, t)} · {t("forms.answer.fileReady")}
          </span>
        </span>
        <Button
          id={id}
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t("forms.answer.removeFile")}
          onClick={() => onChange(undefined)}
        >
          <X aria-hidden />
        </Button>
      </div>
    );
  }
  return (
    <div {...getRootProps()}>
      <input {...getInputProps({ "aria-labelledby": labelledBy })} />
      <button
        id={id}
        type="button"
        onClick={open}
        aria-labelledby={`${labelledBy} ${id}-action`}
        aria-describedby={noteIdOf(question.id)}
        className={cn(
          "grid w-full justify-items-center gap-2 rounded-card border-2 border-dashed border-[color-mix(in_srgb,var(--tint)_45%,var(--surface))] px-4 hover:border-(--tint)",
          size === "large" ? "bg-surface py-7 tablet:py-9.5" : "bg-field py-5",
          isDragActive && "border-(--tint) border-solid",
        )}
      >
        <Upload className="size-7 text-(--tint)" aria-hidden />
        <span id={`${id}-action`} className="text-[17px] font-bold">
          {t("forms.answer.chooseFile")}
        </span>
        <span className="text-[13px] text-ink/80">
          {t("forms.answer.dropHint", { size: sizeOf(FORM_FILE_MAX_BYTES, t) })}
        </span>
      </button>
    </div>
  );
}
