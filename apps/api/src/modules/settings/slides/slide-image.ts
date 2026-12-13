import { reencodeImage, type WebpImage } from "../../../core/storage/image/reencode-image";

/** Covers a tall half-screen column on a large display without blowing past the size limit. */
export function toSlideImage(upload: Buffer): Promise<WebpImage> {
  return reencodeImage(upload, {
    width: 1600,
    height: 1600,
    fit: "inside",
    withoutEnlargement: true,
  });
}
