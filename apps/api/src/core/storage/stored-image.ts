import { UnsupportedMediaTypeException } from "@nestjs/common";
import sharp from "sharp";

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
/** About 40 megapixels: enough for any camera, and a ceiling on decoding bombs. */
const MAX_INPUT_PIXELS = 40_000_000;
/** The longest side kept. Covers and gallery pictures never show larger. */
const MAX_SIDE = 2000;

export interface StoredImage {
  content: Buffer;
  contentType: "image/webp";
}

/**
 * As profile photos: the format is read from the bytes, then the picture is
 * re-encoded as WebP, so EXIF, GPS and anything hidden in the original are
 * dropped. The proportions are kept; only an oversized picture is shrunk.
 */
export async function toStoredImage(upload: Buffer): Promise<StoredImage> {
  const image = sharp(upload, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });
  const format = await image
    .metadata()
    .then((meta) => meta.format)
    .catch(() => undefined);
  if (!format || !ACCEPTED_FORMATS.has(format)) {
    throw new UnsupportedMediaTypeException("Use a JPG, PNG or WEBP image");
  }
  const content = await image
    .rotate()
    .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer()
    .catch(() => {
      throw new UnsupportedMediaTypeException("This image can't be read");
    });
  return { content, contentType: "image/webp" };
}
