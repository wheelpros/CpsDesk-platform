import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import { getDocument } from "./pdfjs";

type Loaded =
  { status: "loading" } | { status: "failed" } | { status: "ready"; pdf: PDFDocumentProxy };

/** Downloads a PDF to be drawn. */
export function usePdf(url: string): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  useEffect(() => {
    let current = true;
    setLoaded({ status: "loading" });
    const task = getDocument({ url, disableRange: true, disableStream: true });
    task.promise.then(
      (pdf) => current && setLoaded({ status: "ready", pdf }),
      () => current && setLoaded({ status: "failed" }),
    );
    return () => {
      current = false;
      void task.destroy();
    };
  }, [url]);
  return loaded;
}
