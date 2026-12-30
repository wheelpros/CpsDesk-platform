import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useState } from "react";

GlobalWorkerOptions.workerSrc = workerUrl;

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
