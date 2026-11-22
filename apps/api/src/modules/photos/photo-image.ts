import { UnsupportedMediaTypeException } from "@nestjs/common";
import sharp from "sharp";

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
/** About 40 megapixels: enough for any phone photo, and a ceiling on decoding bombs. */
const MAX_INPUT_PIXELS = 40_000_000;
const SIZE = 512;

export interface ProfilePhoto {
  content: Buffer;
  contentType: "image/webp";
}

/**
 * Reads the format from the bytes themselves (never the file name or the
 * declared type), then re-encodes a 512px square WebP. Only pixels survive:
 * EXIF, GPS and anything hidden in the original are dropped.
 */
export async function toProfilePhoto(upload: Buffer): Promise<ProfilePhoto> {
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
    .resize(SIZE, SIZE, { fit: "cover" })
    .webp({ quality: 82 })
    .toBuffer()
    .catch(() => {
      throw new UnsupportedMediaTypeException("This image can't be read");
    });
  return { content, contentType: "image/webp" };
}
