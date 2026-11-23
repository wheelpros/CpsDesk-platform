import type { StoredFile } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";

/** Pictures that open larger in a dialog when chosen. */
export function PictureGrid({
  pictures,
  label,
}: {
  pictures: readonly StoredFile[];
  label: string;
}) {
  const [open, setOpen] = useState<StoredFile | null>(null);
  return (
    <>
      <ul aria-label={label} className="grid grid-cols-2 gap-2.5 tablet:grid-cols-3">
        {pictures.map((picture) => (
          <li key={picture.id}>
            <PictureButton picture={picture} onOpen={setOpen} className="aspect-video" />
          </li>
        ))}
      </ul>
      <Lightbox picture={open} onClose={() => setOpen(null)} />
    </>
  );
}

interface PictureButtonProps {
  picture: StoredFile;
  onOpen: (picture: StoredFile) => void;
  className?: string;
}

export function PictureButton({ picture, onOpen, className }: PictureButtonProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => onOpen(picture)}
      aria-label={t("projects.lightbox.open", { name: picture.name })}
      className={`block w-full overflow-hidden rounded-control bg-field outline-none focus-visible:ring-3 focus-visible:ring-brand/30 ${className ?? ""}`}
    >
      <img src={picture.url} alt="" className="size-full object-cover" />
    </button>
  );
}

export function Lightbox({
  picture,
  onClose,
}: {
  picture: StoredFile | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={picture !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")} className="max-w-[min(64rem,calc(100%-2rem))]">
        <DialogTitle>
          <bdi>{picture?.name}</bdi>
        </DialogTitle>
        {picture && (
          <img
            src={picture.url}
            alt=""
            className="max-h-[75dvh] w-full rounded-control object-contain"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
