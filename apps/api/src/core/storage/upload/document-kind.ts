import { UnsupportedMediaTypeException } from "@nestjs/common";

export interface DocumentKind {
  contentType: string;
  extension: string;
}

const PDF = { contentType: "application/pdf", extension: "pdf" };
const TXT = { contentType: "text/plain; charset=utf-8", extension: "txt" };
const MD = { contentType: "text/markdown; charset=utf-8", extension: "md" };
const DOC = { contentType: "application/msword", extension: "doc" };
const XLS = { contentType: "application/vnd.ms-excel", extension: "xls" };
const DOCX = {
  contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  extension: "docx",
};
const XLSX = {
  contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  extension: "xlsx",
};
const ARCHIVE = { contentType: "application/zip", extension: "zip" };

const OLE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

const extensionOf = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "";

export function isPlainText(bytes: Buffer): boolean {
  if (bytes.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

/** Office Open XML packages name their parts in plain text in the zip directory. */
const hasPart = (bytes: Buffer, folder: string) => bytes.includes(Buffer.from(folder, "latin1"));

/**
 * What a document really is, read from its bytes. The name's extension only
 * chooses between formats that share a container (a .doc and an .xls are both
 * OLE files, a .docx is a zip); it never makes bytes pass as something they are
 * not. Archives are kept as they are and never opened here.
 */
export function sniffDocument(bytes: Buffer, name: string): DocumentKind {
  const extension = extensionOf(name);
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-") return PDF;
  if (bytes.subarray(0, 8).equals(OLE)) {
    if (extension === "doc") return DOC;
    if (extension === "xls") return XLS;
  }
  if (bytes.subarray(0, 4).equals(ZIP)) {
    if (extension === "zip") return ARCHIVE;
    const isOffice = hasPart(bytes, "[Content_Types].xml");
    if (extension === "docx" && isOffice && hasPart(bytes, "word/")) return DOCX;
    if (extension === "xlsx" && isOffice && hasPart(bytes, "xl/")) return XLSX;
  }
  if (isPlainText(bytes)) {
    if (extension === "md") return MD;
    if (extension === "txt") return TXT;
  }
  throw new UnsupportedMediaTypeException("Use a PDF, TXT, MD, DOC, DOCX, XLS, XLSX or ZIP file");
}

/** A file name that is safe to store and show: no folders, no control characters. */
export function cleanFileName(name: string, fallback: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const clean = base.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return (clean || fallback).slice(-255);
}
