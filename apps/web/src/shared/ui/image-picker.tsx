import { IMAGE_ACCEPT, IMAGE_MAX_BYTES } from "@cpsdesk/contracts";
import { Trash2, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { FileUploadTile } from "./files/tiles/file-upload-tile";
import { Button } from "@/shared/ui/button";

/** A picked image the page hasn't sent yet, or null for "remove the one there is". */
export type ImageChange = { file: File } | { remove: true } | null;

interface ImagePickerProps {
  label: string;
  /** Beside the label. */
  aside?: ReactNode;
  /** What's saved now. */
  currentUrl: string | null;
  change: ImageChange;
  onChange: (change: ImageChange) => void;
  disabled?: boolean;
  /** The frame's shape; a 16:9 frame unless the page wants a banner. */
  frameClassName?: string;
  /** A size limit of the page's own, with the sentences that state it. */
  limit?: ImageLimit;
}

export interface ImageLimit {
  maxBytes: number;
  hint: string;
  tooBig: string;
}

const PROJECT_IMAGE_LIMIT: ImageLimit = {
  maxBytes: IMAGE_MAX_BYTES,
  hint: "projects.files.imageHint",
  tooBig: "projects.files.imageTooBig",
};

/** Why a picked file can't be used, before it's sent: the API checks the bytes again. */
export function imageProblem(file: File, limit = PROJECT_IMAGE_LIMIT): string | null {
  if (!(IMAGE_ACCEPT as readonly string[]).includes(file.type)) return "projects.files.imageType";
  if (file.size > limit.maxBytes) return limit.tooBig;
  return null;
}

/**
 * Choose a picture, see it, and save it with the form; or take the current
 * one off. The upload button sits inside the picture's frame, over the image
 * once there is one.
 */
export function ImagePicker({
  label,
  aside,
  currentUrl,
  change,
  onChange,
  disabled,
  frameClassName,
  limit = PROJECT_IMAGE_LIMIT,
}: ImagePickerProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const picked = change && "file" in change ? change.file : null;
  const preview = usePreview(picked);
  const shown = preview ?? (change && "remove" in change ? null : currentUrl);

  function pick(file: File | undefined) {
    if (!file) return;
    const why = imageProblem(file, limit);
    setProblem(why);
    if (!why) onChange({ file });
    if (input.current) input.current.value = "";
  }

  return (
    <div className="grid gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-[13px]" id={`${inputId}-label`}>
          {label}
        </span>
        {aside}
      </div>
      {shown ? (
        <div
          className={cn(
            "relative grid aspect-video w-full place-items-center overflow-hidden rounded-control border border-dashed border-field-line bg-field",
            frameClassName,
          )}
        >
          <img src={shown} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute end-3 bottom-3 flex flex-wrap gap-2">
            <div className="flex flex-wrap justify-center gap-2">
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
                <Upload aria-hidden />
                {t("projects.files.replaceImage")}
              </Button>
              {shown && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={disabled}
                  onClick={() => onChange(currentUrl && !picked ? { remove: true } : null)}
                >
                  <Trash2 aria-hidden />
                  {t("projects.files.removeImage")}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-52">
          <FileUploadTile
            kind="images"
            label={t("projects.files.addImages")}
            inputLabel={label}
            hint={t(limit.hint)}
            accept={IMAGE_ACCEPT.join(",")}
            disabled={disabled}
            onPick={(files) => pick(files?.[0])}
          />
        </div>
      )}
      {(shown || problem) && (
        <p
          role={problem ? "alert" : undefined}
          className={problem ? "text-[13px] text-danger" : "text-xs text-ink-muted"}
        >
          {t(problem ?? limit.hint)}
        </p>
      )}
    </div>
  );
}

/** A data: URL, which the production Content-Security-Policy allows for images (blob: it doesn't). */
export function usePreview(file: File | null): string | null {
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
