import sharp from "sharp";
import type { UploadFile } from "../multipart";

/** An SVG drawing as a JPEG photo-style file, the way a person would upload one. */
export async function jpeg(svg: string, name: string): Promise<UploadFile> {
  const content = await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
  return { name, type: "image/jpeg", content };
}

export async function png(svg: string, name: string): Promise<UploadFile> {
  const content = await sharp(Buffer.from(svg)).png().toBuffer();
  return { name, type: "image/png", content };
}

/** A one-page PDF report: a plain document, enough to open and preview. */
export function pdf(name: string): UploadFile {
  const content = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
      "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\n" +
      "trailer<</Root 1 0 R>>\n%%EOF\n",
  );
  return { name, type: "application/pdf", content };
}
