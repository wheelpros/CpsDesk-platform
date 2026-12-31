import { CONTRACT_FILE_MAX_BYTES } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { FileText, Upload } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { FIELD_LABEL } from "@/shared/ui/form-field";
import { PDF_TYPE, pdfProblem } from "./pdf-problem";

const MAX_SIZE = { size: CONTRACT_FILE_MAX_BYTES / 1024 / 1024 };

interface PdfFieldProps {
  label: string;
  /** The PDF there is now, chosen or already saved. */
  fileName: string | null;
  onPick: (file: File) => void;
  error?: string;
  disabled?: boolean;
}

/** One PDF, opened to check it before it is handed over. Choosing again replaces it. */
export function PdfField({ label, fileName, onPick, error, disabled }: PdfFieldProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const check = useMutation({
    mutationFn: pdfProblem,
    onSuccess: (problem, file) => {
      if (!problem) onPick(file);
    },
  });
  const isBusy = disabled || check.isPending;

  function message() {
    if (check.isError) return errorMessage(check.error, t);
    return check.data ? t(check.data, MAX_SIZE) : error;
  }

  return (
    <div className="grid gap-2">
      <span className={FIELD_LABEL}>{label}</span>
      <div className="flex flex-wrap items-center gap-3 rounded-control bg-field px-3.5 py-2.5">
        {fileName && (
          <>
            <FileText aria-hidden className="size-5 shrink-0 text-ink-muted" />
            <span className="flex min-w-0 flex-1 text-sm font-bold">
              <bdi className="truncate">{fileName}</bdi>
            </span>
          </>
        )}
        <Button
          type="button"
          variant="secondary"
          disabled={isBusy}
          aria-busy={isBusy}
          onClick={() => input.current?.click()}
        >
          <Upload aria-hidden />
          {t(fileName ? "contracts.upload.replace" : "contracts.upload.choose")}
        </Button>
        {!fileName && (
          // The muted grey is a shade too faint on the field colour.
          <span className="text-xs text-tab-ink">{t("contracts.upload.fileRule", MAX_SIZE)}</span>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={PDF_TYPE}
        hidden
        aria-label={label}
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          if (file) check.mutate(file);
          // The same file can be chosen again after a refusal.
          event.target.value = "";
        }}
      />
      {message() && (
        <p role="alert" className="text-[13px] text-danger">
          {message()}
        </p>
      )}
    </div>
  );
}
