import { ImagePlus, Upload } from "lucide-react";

export const uploadTileClassName =
  "relative grid min-h-40 place-items-center rounded-xl border border-dashed border-field-line bg-canvas text-center hover:bg-nav-hover focus-within:ring-3 focus-within:ring-focus/30 focus-visible:ring-3 focus-visible:ring-focus/30";

interface UploadTileFaceProps {
  kind: "images" | "documents";
  label: string;
  hint: string;
  titleId?: string;
  hintId?: string;
}

export function UploadTileFace({ kind, label, hint, titleId, hintId }: UploadTileFaceProps) {
  const Icon = kind === "images" ? ImagePlus : Upload;
  return (
    <span className="grid justify-items-center gap-1.5 px-3 py-4">
      <Icon className="size-7 text-ink-faint" aria-hidden />
      <span id={titleId} className="text-[13px] font-bold">
        {label}
      </span>
      <span id={hintId} className="text-[11px] text-ink-muted">
        {hint}
      </span>
    </span>
  );
}
