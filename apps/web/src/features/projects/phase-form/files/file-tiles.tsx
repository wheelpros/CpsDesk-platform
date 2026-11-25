import type { StoredFile } from "@cpsdesk/contracts";
import { FileText, ImagePlus, Upload, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { sizeOf } from "@/shared/ui/file-list";
import { usePreview } from "@/features/projects/media/image-picker";

export type TileKind = "documents" | "images";

interface FileTilesProps {
  kind: TileKind;
  kept: readonly StoredFile[];
  added: readonly File[];
  onRemoveKept: (id: string) => void;
  onRemoveAdded: (index: number) => void;
  /** The chooser laid over the upload tile; none once the list is full. */
  upload?: {
    accept: string;
    label: string;
    hint: string;
    onPick: (files: FileList | null) => void;
  };
  disabled?: boolean;
}

/**
 * Files and pictures as preview cards: a square preview (the picture, or a
 * file icon with its type), then the name and size. The upload tile comes
 * last in the cover's style, and stands alone while the list is empty.
 */
export function FileTiles({
  kind,
  kept,
  added,
  onRemoveKept,
  onRemoveAdded,
  upload,
  disabled,
}: FileTilesProps) {
  const { t } = useTranslation();
  const removed = (name: string, remove: () => void) => () => {
    remove();
    toast.warning(t("projects.files.fileRemoved", { name: isolate(name) }));
  };
  return (
    <ul className="grid grid-cols-2 gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
      {kept.map((file) => (
        <TileCard
          key={file.id}
          kind={kind}
          name={file.name}
          size={file.sizeBytes}
          url={file.url}
          onRemove={removed(file.name, () => onRemoveKept(file.id))}
          disabled={disabled}
        />
      ))}
      {added.map((file, index) => (
        <PendingCard
          key={`${file.name}-${index}`}
          kind={kind}
          file={file}
          onRemove={removed(file.name, () => onRemoveAdded(index))}
          disabled={disabled}
        />
      ))}
      {upload && <UploadTile kind={kind} upload={upload} disabled={disabled} />}
    </ul>
  );
}

function UploadTile({
  kind,
  upload,
  disabled,
}: {
  kind: TileKind;
  upload: NonNullable<FileTilesProps["upload"]>;
  disabled?: boolean;
}) {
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

function PendingCard({
  kind,
  file,
  onRemove,
  disabled,
}: {
  kind: TileKind;
  file: File;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const preview = usePreview(kind === "images" ? file : null);
  return (
    <TileCard
      kind={kind}
      name={file.name}
      size={file.size}
      url={preview}
      pending
      onRemove={onRemove}
      disabled={disabled}
    />
  );
}

interface TileCardProps {
  kind: TileKind;
  name: string;
  size: number;
  url: string | null;
  pending?: boolean;
  onRemove: () => void;
  disabled?: boolean;
}

const extensionOf = (name: string) =>
  name.includes(".") ? name.split(".").pop()!.toUpperCase().slice(0, 4) : "";

function TileCard({ kind, name, size, url, pending, onRemove, disabled }: TileCardProps) {
  const { t } = useTranslation();
  return (
    <li className="grid content-start overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative grid aspect-square place-items-center bg-canvas">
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
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={t("projects.files.removeNamed", { name })}
          className="absolute end-1.5 top-1.5 grid size-7 place-items-center rounded-full border border-line bg-surface text-ink after:absolute after:-inset-2 hover:bg-danger-soft hover:text-danger"
        >
          <X className="size-3.5" aria-hidden />
        </button>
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
