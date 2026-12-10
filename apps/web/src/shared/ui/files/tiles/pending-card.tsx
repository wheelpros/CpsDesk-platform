import { usePreview } from "@/shared/ui/image-picker";
import { TileKind, TileCard } from "./tile-card";

interface PendingCardProps {
  kind: TileKind;
  file: File;
  onRemove?: () => void;
  disabled?: boolean;
}

/** A picked file that isn't saved yet. */
export function PendingCard({ kind, file, onRemove, disabled }: PendingCardProps) {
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
