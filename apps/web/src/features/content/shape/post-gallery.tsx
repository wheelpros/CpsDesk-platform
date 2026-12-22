import type { ContentShape, StoredFile } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Lightbox, PictureButton } from "@/shared/ui/lightbox";
import { SHAPE_ASPECT } from "./shape-classes";

interface PostGalleryProps {
  images: readonly StoredFile[];
  shape: ContentShape;
}

/** The post's pictures in its shape: one large, which opens whole, and small ones to switch to. */
export function PostGallery({ images, shape }: PostGalleryProps) {
  const { t } = useTranslation();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [open, setOpen] = useState<StoredFile | null>(null);
  const chosen = images.find((image) => image.id === chosenId) ?? images[0];
  if (!chosen) return null;
  return (
    <div className="grid gap-2.5">
      <PictureButton picture={chosen} onOpen={setOpen} className={SHAPE_ASPECT[shape]} />
      {images.length > 1 && (
        <ul aria-label={t("content.details.images")} className="grid grid-cols-4 gap-2.5">
          {images.map((image) => (
            <li key={image.id}>
              <button
                type="button"
                aria-pressed={image.id === chosen.id}
                aria-label={t("content.details.showImage", { name: image.name })}
                onClick={() => setChosenId(image.id)}
                className={cn(
                  "block w-full overflow-hidden rounded-control border-2 border-transparent bg-field outline-none focus-visible:ring-3 focus-visible:ring-focus/30 aria-pressed:border-brand",
                  SHAPE_ASPECT[shape],
                )}
              >
                <img src={image.url} alt="" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Lightbox picture={open} onClose={() => setOpen(null)} />
    </div>
  );
}
