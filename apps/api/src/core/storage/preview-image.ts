import sharp from "sharp";

/** About 40 megapixels: enough for any camera, and a ceiling on decoding bombs. */
const MAX_INPUT_PIXELS = 40_000_000;
/** Large enough for the preview dialog, small enough for the grid. */
const MAX_SIDE = 1200;

/**
 * A WebP preview of a picture, with EXIF and GPS dropped, or null when it
 * can't be drawn (HEIC, PSD, EPS). The original is kept as it came.
 */
export async function previewImage(path: string): Promise<Buffer | null> {
  return sharp(path, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" })
    .rotate()
    .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer()
    .catch(() => null);
}
