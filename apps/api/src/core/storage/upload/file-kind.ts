import { open } from "node:fs/promises";
import { extname } from "node:path";
import { UnsupportedMediaTypeException } from "@nestjs/common";
import type { LibraryKind } from "@cpsdesk/contracts";
import { isPlainText } from "./document-kind";

export interface FileKind {
  kind: LibraryKind;
  contentType: string;
  /** The extensions a file of this type may carry; the first is added when it has none. */
  extensions: readonly string[];
}

const as = (kind: LibraryKind, contentType: string, ...extensions: string[]): FileKind => ({
  kind,
  contentType,
  extensions,
});

const OPEN_XML = "application/vnd.openxmlformats-officedocument";
const OPEN_DOCUMENT = "application/vnd.oasis.opendocument";

/** What may be kept, by the format read from the bytes. Anything else is refused. */
const BY_FORMAT: Record<string, readonly FileKind[]> = {
  pdf: [as("pdf", "application/pdf", "pdf"), as("image", "application/postscript", "ai")],
  docx: [as("document", `${OPEN_XML}.wordprocessingml.document`, "docx")],
  pptx: [as("document", `${OPEN_XML}.presentationml.presentation`, "pptx")],
  xlsx: [as("sheet", `${OPEN_XML}.spreadsheetml.sheet`, "xlsx")],
  odt: [as("document", `${OPEN_DOCUMENT}.text`, "odt")],
  odp: [as("document", `${OPEN_DOCUMENT}.presentation`, "odp")],
  ods: [as("sheet", `${OPEN_DOCUMENT}.spreadsheet`, "ods")],
  rtf: [as("document", "application/rtf", "rtf")],
  // A .doc, .xls and .ppt share one container, so the name chooses between them.
  cfb: [
    as("document", "application/msword", "doc"),
    as("document", "application/vnd.ms-powerpoint", "ppt"),
    as("sheet", "application/vnd.ms-excel", "xls"),
  ],
  jpg: [as("image", "image/jpeg", "jpg", "jpeg")],
  png: [as("image", "image/png", "png")],
  webp: [as("image", "image/webp", "webp")],
  gif: [as("image", "image/gif", "gif")],
  heic: [as("image", "image/heic", "heic", "heif")],
  psd: [as("image", "image/vnd.adobe.photoshop", "psd")],
  ps: [as("image", "application/postscript", "eps", "ai")],
  eps: [as("image", "application/postscript", "eps", "ai")],
  mp4: [as("media", "video/mp4", "mp4", "m4v")],
  m4v: [as("media", "video/mp4", "m4v", "mp4")],
  mov: [as("media", "video/quicktime", "mov")],
  webm: [as("media", "video/webm", "webm")],
  avi: [as("media", "video/x-msvideo", "avi")],
  mp3: [as("media", "audio/mpeg", "mp3")],
  m4a: [as("media", "audio/mp4", "m4a")],
  wav: [as("media", "audio/wav", "wav")],
  ogg: [as("media", "audio/ogg", "ogg", "oga")],
  zip: [as("archive", "application/zip", "zip")],
  rar: [as("archive", "application/vnd.rar", "rar")],
  "7z": [as("archive", "application/x-7z-compressed", "7z")],
};

/** Plain text has no signature: its bytes must read as text and its name choose the kind. */
const TEXT: readonly FileKind[] = [
  as("document", "text/plain; charset=utf-8", "txt"),
  as("document", "text/markdown; charset=utf-8", "md"),
  as("sheet", "text/csv; charset=utf-8", "csv"),
];

/** Enough of a text file to tell it is one. */
const TEXT_SAMPLE_BYTES = 64 * 1024;

/**
 * What a file on disk really is, read from its bytes. The name only chooses
 * between formats that share a container, and has to agree with the bytes,
 * so a renamed program is refused.
 */
export async function fileKindOf(path: string, name: string): Promise<FileKind> {
  const extension = extname(name).slice(1).toLowerCase();
  // file-type ships as ES modules only, which this CommonJS build loads on demand.
  const { fileTypeFromFile } = await import("file-type");
  const format = await fileTypeFromFile(path);
  const candidates = format ? (BY_FORMAT[format.ext] ?? []) : await textKinds(path);
  const found = extension
    ? candidates.find((candidate) => candidate.extensions.includes(extension))
    : candidates[0];
  if (!found) throw new UnsupportedMediaTypeException("This type of file can't be uploaded");
  return found;
}

/** The name with its extension, for a file that came without one. */
export function nameWithExtension(name: string, file: FileKind): string {
  return extname(name) ? name : `${name}.${file.extensions[0]}`;
}

async function textKinds(path: string): Promise<readonly FileKind[]> {
  const file = await open(path, "r");
  try {
    const sample = Buffer.alloc(TEXT_SAMPLE_BYTES);
    const { bytesRead } = await file.read(sample, 0, TEXT_SAMPLE_BYTES, 0);
    const read = sample.subarray(0, bytesRead);
    const whole = bytesRead < TEXT_SAMPLE_BYTES ? read : withoutCutCharacter(read);
    return isPlainText(whole) ? TEXT : [];
  } finally {
    await file.close();
  }
}

/** A sample of a longer file may end inside a UTF-8 character; drops that last part. */
function withoutCutCharacter(sample: Buffer): Buffer {
  let end = sample.length;
  while (end > 0 && (sample[end - 1]! & 0xc0) === 0x80) end--;
  return sample.subarray(0, end > 0 && sample[end - 1]! >= 0xc0 ? end - 1 : sample.length);
}
