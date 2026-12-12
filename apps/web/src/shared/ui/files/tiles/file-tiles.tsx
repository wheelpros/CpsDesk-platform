import type { StoredFile } from "@cpsdesk/contracts";
import { PendingCard } from "./pending-card";
import { TileKind, TileCard } from "./tile-card";
import { UploadTile, type UploadChooser } from "./upload-tile";

interface FileTilesProps {
  kind: TileKind;
  kept: readonly StoredFile[];
  added: readonly File[];
  /** No remove button without them. */
  onRemoveKept?: (file: StoredFile) => void;
  onRemoveAdded?: (index: number) => void;
  /** None once the list is full. */
  upload?: UploadChooser;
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
  return (
    <ul className="grid grid-cols-2 gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
      {kept.map((file) => (
        <TileCard
          key={file.id}
          kind={kind}
          name={file.name}
          size={file.sizeBytes}
          url={file.url}
          onRemove={onRemoveKept && (() => onRemoveKept(file))}
          disabled={disabled}
        />
      ))}
      {added.map((file, index) => (
        <PendingCard
          key={`${file.name}-${index}`}
          kind={kind}
          file={file}
          onRemove={onRemoveAdded && (() => onRemoveAdded(index))}
          disabled={disabled}
        />
      ))}
      {upload && <UploadTile kind={kind} upload={upload} disabled={disabled} />}
    </ul>
  );
}
