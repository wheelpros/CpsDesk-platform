import type { LibraryKind } from "@cpsdesk/contracts";
import {
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType,
  FileVideo,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";

interface KindLook {
  icon: LucideIcon;
  /** Fills and icons only, never text. */
  className: string;
}

const LOOKS: Record<LibraryKind, KindLook> = {
  pdf: { icon: FileType, className: "bg-kind-pdf/12 text-kind-pdf" },
  document: { icon: FileText, className: "bg-kind-document/12 text-kind-document" },
  sheet: { icon: FileSpreadsheet, className: "bg-kind-sheet/12 text-kind-sheet" },
  image: { icon: FileImage, className: "bg-kind-image/12 text-kind-image" },
  media: { icon: FileVideo, className: "bg-kind-media/12 text-kind-media" },
  archive: { icon: FileArchive, className: "bg-kind-archive/12 text-kind-archive" },
};

export interface ArtFile {
  kind: LibraryKind;
  preview: "image" | "pdf" | "text" | null;
  previewUrl: string | null;
}

interface FileArtProps {
  file: ArtFile;
  className?: string;
  iconClassName?: string;
}

/** A file's face: its picture, or its type's icon on a tint. Decorative; the name is beside it. */
export function FileArt({ file, className, iconClassName }: FileArtProps) {
  const { icon: Icon, className: tint } = LOOKS[file.kind];
  return (
    <span className={cn("grid place-items-center overflow-hidden", tint, className)}>
      {file.preview === "image" && file.previewUrl ? (
        <img src={file.previewUrl} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <Icon className={iconClassName} aria-hidden />
      )}
    </span>
  );
}
