import { DOCUMENT_ACCEPT, DOCUMENT_MAX_BYTES, IMAGE_ACCEPT } from "@cpsdesk/contracts";
import { imageProblem } from "@/shared/ui/image-picker";

/** Pictures, documents, or either in one list. */
export type AcceptedFiles = "documents" | "images" | "any";

const isDocument = (file: File) =>
  (DOCUMENT_ACCEPT as readonly string[]).includes(
    `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`,
  );
const isImage = (file: File) => (IMAGE_ACCEPT as readonly string[]).includes(file.type);
const tooBig = (file: File) =>
  file.size > DOCUMENT_MAX_BYTES ? "projects.files.documentTooBig" : null;

/** What each list lets the chooser offer, and why a picked file can't be used. */
export const ACCEPTED: Record<
  AcceptedFiles,
  { accept: string; problem: (file: File) => string | null }
> = {
  images: { accept: IMAGE_ACCEPT.join(","), problem: imageProblem },
  documents: {
    accept: DOCUMENT_ACCEPT.join(","),
    problem: (file) => (isDocument(file) ? tooBig(file) : "projects.files.documentType"),
  },
  any: {
    accept: [...DOCUMENT_ACCEPT, ...IMAGE_ACCEPT].join(","),
    problem: (file) =>
      isDocument(file) || isImage(file) ? tooBig(file) : "projects.files.anyType",
  },
};
