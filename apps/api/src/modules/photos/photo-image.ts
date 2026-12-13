import { reencodeImage, type WebpImage } from "../../core/storage/image/reencode-image";

const SIZE = 512;

/** A profile photo: a square, cropped to fill. */
export function toProfilePhoto(upload: Buffer): Promise<WebpImage> {
  return reencodeImage(upload, { width: SIZE, height: SIZE, fit: "cover" });
}
