import { FileText, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { sizeOf } from "@/shared/ui/file-list";

export type TileKind = "documents" | "images";

export interface TileCardProps {
  kind: TileKind;
  name: string;
  size: number;
  url: string | null;
  pending?: boolean;
  onRemove?: () => void;
  disabled?: boolean;
}

export const extensionOf = (name: string) =>
  name.includes(".") ? name.split(".").pop()!.toUpperCase().slice(0, 4) : "";

export function TileCard({ kind, name, size, url, pending, onRemove, disabled }: TileCardProps) {
  const { t } = useTranslation();
  return (
    <li className="grid content-start overflow-hidden rounded-xl border border-line bg-surface">
      {/* A form may set --tile-aspect to preview pictures in the shape they'll have. */}
      <div className="relative grid aspect-(--tile-aspect,1/1) place-items-center bg-canvas">
        {kind === "images" ? (
          url && <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span aria-hidden className="grid justify-items-center gap-1.5">
            <FileText className="size-9 text-ink-faint" />
            {extensionOf(name) && (
              <span
                dir="ltr"
                className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-extrabold text-ink"
              >
                {extensionOf(name)}
              </span>
            )}
          </span>
        )}
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            aria-label={t("projects.files.removeNamed", { name })}
            className="absolute end-1.5 top-1.5 grid size-7 place-items-center rounded-full border border-line bg-surface text-ink after:absolute after:-inset-2 hover:bg-danger-soft hover:text-danger"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        )}
        {pending && (
          <span className="absolute start-1.5 bottom-1.5 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-bold text-ink">
            {t("projects.files.notSaved")}
          </span>
        )}
      </div>
      <span className="flex min-w-0 items-baseline gap-1.5 border-t border-line px-2.5 py-2 text-xs">
        <span className="min-w-0 flex-1 truncate font-bold">
          <bdi>{name}</bdi>
        </span>
        <span className="shrink-0 text-ink-muted tabular-nums">{sizeOf(size, t)}</span>
      </span>
    </li>
  );
}
