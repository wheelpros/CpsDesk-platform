import { getDocument } from "./pdfjs";

/** Whether the portal could show this PDF. One that asks for a password can't be read here either. */
export async function canOpenPdf(file: File): Promise<boolean> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    await pdf.getPage(1);
    return true;
  } catch {
    return false;
  } finally {
    void task.destroy();
  }
}
