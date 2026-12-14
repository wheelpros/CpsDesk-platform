import { useId, type ChangeEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { UploadTileFace, uploadTileClassName } from "./upload-tile-face";

interface FileUploadTileProps {
  kind: "images" | "documents";
  label: string;
  inputLabel?: string;
  hint: string;
  accept: string;
  disabled?: boolean;
  multiple?: boolean;
  onPick: (files: FileList | null) => void;
}

export function FileUploadTile({
  kind,
  label,
  inputLabel,
  hint,
  accept,
  disabled,
  multiple,
  onPick,
}: FileUploadTileProps) {
  const hintId = useId();

  function pick(event: ChangeEvent<HTMLInputElement>) {
    onPick(event.currentTarget.files);
    event.currentTarget.value = "";
  }

  return (
    <div className={cn(uploadTileClassName, disabled && "opacity-60")}>
      <UploadTileFace kind={kind} label={label} hint={hint} hintId={hintId} />
      <input
        type="file"
        aria-label={inputLabel ?? label}
        aria-describedby={hintId}
        accept={accept}
        disabled={disabled}
        multiple={multiple}
        onChange={pick}
        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
      />
    </div>
  );
}
