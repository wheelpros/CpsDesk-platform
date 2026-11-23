import { IMAGE_ACCEPT, IMAGE_MAX_BYTES } from "@cpsdesk/contracts";
import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

/** A picked image the page hasn't sent yet, or null for "remove the one there is". */
export type ImageChange = { file: File } | { remove: true } | null;

interface ImagePickerProps {
  label: string;
  /** What's saved now. */
  currentUrl: string | null;
  change: ImageChange;
  onChange: (change: ImageChange) => void;
  disabled?: boolean;
}

/** Why a picked file can't be used, before it's sent: the API checks the bytes again. */
export function imageProblem(file: File): string | null {
  if (!(IMAGE_ACCEPT as readonly string[]).includes(file.type)) return "projects.files.imageType";
  if (file.size > IMAGE_MAX_BYTES) return "projects.files.imageTooBig";
  return null;
}

/** Choose a picture, see it, and save it with the form; or take the current one off. */
export function ImagePicker({ label, currentUrl, change, onChange, disabled }: ImagePickerProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const picked = change && "file" in change ? change.file : null;
  const preview = usePreview(picked);
  const shown = preview ?? (change && "remove" in change ? null : currentUrl);

  function pick(file: File | undefined) {
    if (!file) return;
    const why = imageProblem(file);
    setProblem(why);
    if (!why) onChange({ file });
    if (input.current) input.current.value = "";
  }

  return (
    <div className="grid gap-2.5">
      <span className="text-[13px]" id={`${inputId}-label`}>
        {label}
      </span>
      <div className="grid aspect-video w-full place-items-center overflow-hidden rounded-control border border-dashed border-field-line bg-field">
        {shown ? (
          <img src={shown} alt="" className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-8 text-ink-faint" aria-hidden />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          id={inputId}
          type="file"
          accept={IMAGE_ACCEPT.join(",")}
          className="sr-only"
          aria-labelledby={`${inputId}-label`}
          disabled={disabled}
          onChange={(event) => pick(event.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          {t(shown ? "projects.files.replaceImage" : "projects.files.chooseImage")}
        </Button>
        {shown && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onChange(currentUrl && !picked ? { remove: true } : null)}
          >
            <Trash2 aria-hidden />
            {t("projects.files.removeImage")}
          </Button>
        )}
      </div>
      <p
        role={problem ? "alert" : undefined}
        className={problem ? "text-[13px] text-danger" : "text-xs text-ink-muted"}
      >
        {t(problem ?? "projects.files.imageHint")}
      </p>
    </div>
  );
}

/** A data: URL, which the production Content-Security-Policy allows for images (blob: it doesn't). */
function usePreview(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUrl(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  return url;
}
