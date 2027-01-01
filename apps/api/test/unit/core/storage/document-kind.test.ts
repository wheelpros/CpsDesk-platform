import { describe, expect, it } from "vitest";
import { cleanFileName, sniffDocument } from "../../../../src/core/storage/upload/document-kind";
import { contentDisposition } from "../../../../src/core/storage/content-disposition";

const OLE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
const zipWith = (...parts: string[]) =>
  Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from(parts.join("\0"))]);

describe("sniffDocument", () => {
  it.each([
    [Buffer.from("%PDF-1.7 ..."), "brief.pdf", "application/pdf"],
    [Buffer.from("%PDF-1.7 ..."), "renamed.txt", "application/pdf"],
    [Buffer.from("# Plan\n\nمرحبا"), "plan.md", "text/markdown; charset=utf-8"],
    [Buffer.from("plain words"), "notes.txt", "text/plain; charset=utf-8"],
    [OLE, "old.doc", "application/msword"],
    [OLE, "old.xls", "application/vnd.ms-excel"],
    [
      zipWith("[Content_Types].xml", "word/document.xml"),
      "new.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    [
      zipWith("[Content_Types].xml", "xl/workbook.xml"),
      "sheet.xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    [zipWith("logo.png", "fonts/brand.ttf"), "assets.zip", "application/zip"],
  ])("reads %#: %s as %s", (bytes, name, type) => {
    expect(sniffDocument(bytes, name).contentType).toBe(type);
  });

  it.each([
    [Buffer.from("<html><script>alert(1)</script>"), "page.html"],
    [Buffer.from([0x4d, 0x5a, 0x90, 0x00]), "setup.pdf"],
    [Buffer.from([0x4d, 0x5a, 0x90, 0x00]), "tool.txt"],
    [zipWith("[Content_Types].xml", "xl/workbook.xml"), "sheet.docx"],
    [zipWith("logo.png"), "logo.docx"],
    [zipWith("logo.png"), "assets.rar"],
    [Buffer.from([0x4d, 0x5a, 0x90, 0x00]), "setup.zip"],
    [Buffer.from([0x89, 0x50, 0x4e, 0x47]), "image.png"],
  ])("refuses %#: %s", (bytes, name) => {
    expect(() => sniffDocument(bytes, name)).toThrow(/Use a PDF/);
  });
});

describe("cleanFileName", () => {
  it("drops folders and control characters", () => {
    expect(cleanFileName("..\\..\\evil\u0007.pdf", "file")).toBe("evil.pdf");
    expect(cleanFileName("a/b/تقرير.pdf", "file")).toBe("تقرير.pdf");
    expect(cleanFileName("   ", "file")).toBe("file");
  });
});

describe("contentDisposition", () => {
  it("names the file in ASCII and in UTF-8", () => {
    expect(contentDisposition("attachment", 'تقرير "1".pdf')).toBe(
      `attachment; filename="_____ _1_.pdf"; filename*=UTF-8''${encodeURIComponent('تقرير "1".pdf')}`,
    );
  });
});
