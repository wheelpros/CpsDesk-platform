import { Upload } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Covers the page while files are dragged over it, and says where they would go. */
export function DropOverlay({ folder }: { folder: string | null }) {
  const { t } = useTranslation();
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-30 grid place-content-center justify-items-center gap-2 rounded-panel border-2 border-dashed border-brand bg-brand-soft/95 text-center"
    >
      <Upload className="size-9 text-brand" />
      <p className="text-xl font-extrabold">{t("files.upload.drop")}</p>
      <p>
        <bdi>{folder ?? t("files.folders.allFiles")}</bdi>
      </p>
    </div>
  );
}
