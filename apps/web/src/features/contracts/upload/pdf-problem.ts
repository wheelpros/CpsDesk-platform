import { CONTRACT_FILE_MAX_BYTES } from "@cpsdesk/contracts";

export const PDF_TYPE = "application/pdf";
const PDF_START = "%PDF-";

/**
 * Why this file can't be a contract, or null when it can. The browser goes by
 * the name alone, so the content is read too, with the reader that will show it.
 */
export async function pdfProblem(file: File): Promise<string | null> {
  if (file.type !== PDF_TYPE) return "contracts.upload.wrongType";
  if (file.size > CONTRACT_FILE_MAX_BYTES) return "contracts.upload.tooBig";
  const start = await file.slice(0, PDF_START.length).text();
  if (start !== PDF_START) return "contracts.upload.wrongType";
  const { canOpenPdf } = await import("@/shared/ui/files/pdf/can-open-pdf");
  return (await canOpenPdf(file)) ? null : "contracts.upload.unreadable";
}
