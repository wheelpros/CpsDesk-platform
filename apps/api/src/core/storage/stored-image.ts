import { reencodeImage, type WebpImage } from "./reencode-image";

/** The longest side kept. Covers and gallery pictures never show larger. */
const MAX_SIDE = 2000;

/** A picture to keep, in its own proportions; only an oversized one is shrunk. */
export function toStoredImage(upload: Buffer): Promise<WebpImage> {
  return reencodeImage(upload, {
    width: MAX_SIDE,
    height: MAX_SIDE,
    fit: "inside",
    withoutEnlargement: true,
  });
}
