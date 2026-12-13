import { reencodeImage, type WebpImage } from "../../../core/storage/image/reencode-image";

/** Wide enough for a sharp sidebar logo on a high-density screen; transparency is kept. */
export function toLogoImage(upload: Buffer): Promise<WebpImage> {
  return reencodeImage(upload, {
    width: 800,
    height: 400,
    fit: "inside",
    withoutEnlargement: true,
  });
}
