import { ImagePlus, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TileKind } from "./tile-card";

/** The chooser laid over the tile. */
export interface UploadChooser {
  accept: string;
  label: string;
  hint: string;
  onPick: (files: FileList | null) => void;
}

interface UploadTileProps {
  kind: TileKind;
  upload: UploadChooser;
  disabled?: boolean;
}

/** The last tile, in the cover's style: opens the file chooser. */
export function UploadTile({ kind, upload, disabled }: UploadTileProps) {
  const { t } = useTranslation();
  const Icon = kind === "images" ? ImagePlus : Upload;
  return (
    <li className="relative grid min-h-40 place-items-center rounded-xl border border-dashed border-field-line bg-canvas text-center focus-within:ring-3 focus-within:ring-focus/30 hover:bg-nav-hover">
      <span aria-hidden className="grid justify-items-center gap-1.5 px-3 py-4">
        <Icon className="size-7 text-ink-faint" />
        <span className="text-[13px] font-bold">
          {t(kind === "images" ? "projects.files.addImages" : "projects.files.addFiles")}
        </span>
        <span className="text-[11px] text-ink-muted">{upload.hint}</span>
      </span>
      <input
        type="file"
        multiple
        accept={upload.accept}
        aria-label={upload.label}
        disabled={disabled}
        onChange={(event) => {
          upload.onPick(event.target.files);
          event.target.value = "";
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </li>
  );
}
