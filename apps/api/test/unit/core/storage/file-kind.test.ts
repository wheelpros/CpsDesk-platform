import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fileKindOf, nameWithExtension } from "../../../../src/core/storage/upload/file-kind";

let dir: string;
const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\n%%EOF");
const OLE = Buffer.concat([
  Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
  Buffer.alloc(600),
]);
const png = () =>
  sharp({ create: { width: 8, height: 8, channels: 3, background: "#cc3300" } })
    .png()
    .toBuffer();

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "file-kind-"));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

async function kindOf(name: string, bytes: Buffer) {
  const path = join(dir, crypto.randomUUID());
  await writeFile(path, bytes);
  return fileKindOf(path, name);
}

describe("fileKindOf", () => {
  it("reads the type from the bytes", async () => {
    expect(await kindOf("contract.pdf", PDF)).toMatchObject({
      kind: "pdf",
      contentType: "application/pdf",
    });
    expect(await kindOf("Photo.PNG", await png())).toMatchObject({ kind: "image" });
  });

  it("lets the name choose between formats that share a container", async () => {
    expect((await kindOf("sheet.xls", OLE)).kind).toBe("sheet");
    expect((await kindOf("letter.doc", OLE)).kind).toBe("document");
    expect((await kindOf("logo.ai", PDF)).kind).toBe("image");
  });

  it.each(["notes.txt", "readme.md", "ملاحظات.txt"])("keeps %s as text", async (name) => {
    expect((await kindOf(name, Buffer.from("مرحبا, hello"))).kind).toBe("document");
  });

  it("keeps a long text file whose sample ends inside a character", async () => {
    const bytes = Buffer.concat([Buffer.alloc(64 * 1024 - 1, "a"), Buffer.from("م"), PDF]);
    expect((await kindOf("long.csv", bytes)).kind).toBe("sheet");
  });

  it.each([
    ["a renamed program", "invoice.pdf", Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200)])],
    ["a program", "setup.exe", Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200)])],
    ["a web page", "page.html", Buffer.from("<!doctype html><script>1</script>")],
    [
      "a drawing that can carry script",
      "x.svg",
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    ],
    ["a script", "run.js", Buffer.from("alert(1)")],
    ["bytes under another type's name", "photo.jpg", PDF],
    ["bytes that are nothing known", "data.txt", Buffer.from([0, 1, 2, 3, 0, 255])],
  ])("refuses %s", async (_, name, bytes) => {
    await expect(kindOf(name, bytes)).rejects.toThrow("can't be uploaded");
  });

  it("adds the extension a file came without", async () => {
    const kind = await kindOf("contract", PDF);
    expect(nameWithExtension("contract", kind)).toBe("contract.pdf");
    expect(nameWithExtension("contract.pdf", kind)).toBe("contract.pdf");
  });
});
