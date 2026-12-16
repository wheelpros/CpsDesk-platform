import type { FilePurpose } from "@cpsdesk/db";
import { toStoredImage } from "../../../core/storage/image/stored-image";
import { cleanFileName, sniffDocument } from "../../../core/storage/upload/document-kind";
import type { Upload } from "../../../core/storage/upload/read-upload";
import { isImagePurpose } from "./project-file-purposes";

export interface PreparedProjectFile {
  bytes: Buffer;
  name: string;
  contentType: string;
}

/** Images are re-encoded; documents keep their bytes once their type is known from them. */
export async function prepareProjectFile(
  purpose: FilePurpose,
  upload: Upload,
): Promise<PreparedProjectFile> {
  if (isImagePurpose(purpose)) {
    const image = await toStoredImage(upload.bytes);
    const base = cleanFileName(upload.name, "image").replace(/\.[^.]*$/, "");
    return {
      bytes: image.content,
      name: `${base || "image"}.webp`,
      contentType: image.contentType,
    };
  }
  const kind = sniffDocument(upload.bytes, upload.name);
  return {
    bytes: upload.bytes,
    name: cleanFileName(upload.name, `file.${kind.extension}`),
    contentType: kind.contentType,
  };
}
