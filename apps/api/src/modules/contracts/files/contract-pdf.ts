import { UnsupportedMediaTypeException } from "@nestjs/common";
import { cleanFileName } from "../../../core/storage/upload/document-kind";
import { fileKindOf, nameWithExtension } from "../../../core/storage/upload/file-kind";
import type { SpooledUpload } from "../../../core/storage/upload/spool-upload";

export const PDF_TYPE = "application/pdf";

/** The name an uploaded contract keeps. Refuses anything that isn't really a PDF. */
export async function pdfNameOf(upload: SpooledUpload): Promise<string> {
  const type = await fileKindOf(upload.path, upload.name);
  if (type.contentType !== PDF_TYPE) {
    throw new UnsupportedMediaTypeException("A contract has to be a PDF");
  }
  return cleanFileName(nameWithExtension(upload.name, type), "contract.pdf");
}
