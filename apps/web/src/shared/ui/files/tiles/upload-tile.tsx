import { FileUploadTile } from "./file-upload-tile";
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
  return (
    <li className="grid aspect-(--tile-aspect,auto)">
      <FileUploadTile
        kind={kind}
        label={t(kind === "images" ? "projects.files.addImages" : "projects.files.addFiles")}
        inputLabel={upload.label}
        hint={upload.hint}
        accept={upload.accept}
        onPick={upload.onPick}
        disabled={disabled}
        multiple
      />
    </li>
  );
}
