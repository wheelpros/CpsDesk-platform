import { reencodeImage, type WebpImage } from "../../../core/storage/image/reencode-image";

const SIZE = 512;

/** A company's logo: kept whole, and only ever made smaller. */
export function toCompanyLogo(upload: Buffer): Promise<WebpImage> {
  return reencodeImage(upload, {
    width: SIZE,
    height: SIZE,
    fit: "inside",
    withoutEnlargement: true,
  });
}
