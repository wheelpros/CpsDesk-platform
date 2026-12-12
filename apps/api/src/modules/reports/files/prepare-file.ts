import { extname } from "node:path";
import { cleanFileName, sniffDocument } from "../../../core/storage/upload/document-kind";
import type { Upload } from "../../../core/storage/upload/read-upload";
import { toStoredImage } from "../../../core/storage/image/stored-image";

export interface PreparedFile {
  bytes: Buffer;
  name: string;
  contentType: string;
}

const PICTURES = [".jpg", ".jpeg", ".png", ".webp"];

/**
 * Pictures are re-encoded so only pixels are kept; documents keep their bytes
 * once their type is known. The name only picks which check the bytes must pass.
 */
export async function prepareFile({ bytes, name }: Upload): Promise<PreparedFile> {
  const extension = extname(name);
  if (PICTURES.includes(extension.toLowerCase())) {
    const image = await toStoredImage(bytes);
    const base = cleanFileName(name.slice(0, -extension.length), "image");
    return { bytes: image.content, name: `${base}.webp`, contentType: image.contentType };
  }
  const document = sniffDocument(bytes, name);
  return {
    bytes,
    name: cleanFileName(name, `file.${document.extension}`),
    contentType: document.contentType,
  };
}
