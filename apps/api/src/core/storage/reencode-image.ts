import { UnsupportedMediaTypeException } from "@nestjs/common";
import sharp, { type ResizeOptions } from "sharp";

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
/** About 40 megapixels: enough for any camera, and a ceiling on decoding bombs. */
const MAX_INPUT_PIXELS = 40_000_000;

export interface WebpImage {
  content: Buffer;
  contentType: "image/webp";
}

/**
 * Reads the format from the bytes themselves (never the file name or the
 * declared type), then re-encodes the picture as WebP. Only pixels survive:
 * EXIF, GPS and anything hidden in the original are dropped.
 */
export async function reencodeImage(upload: Buffer, resize: ResizeOptions): Promise<WebpImage> {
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
    .resize(resize)
    .webp({ quality: 82 })
    .toBuffer()
    .catch(() => {
      throw new UnsupportedMediaTypeException("This image can't be read");
    });
  return { content, contentType: "image/webp" };
}
