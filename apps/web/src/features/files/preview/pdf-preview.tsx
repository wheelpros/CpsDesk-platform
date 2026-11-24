import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/shared/ui/skeleton";

GlobalWorkerOptions.workerSrc = workerUrl;

/** Enough to know what a document is; the rest is in the download. */
const MAX_PAGES = 20;
const MAX_SCALE = 2;

type Loaded =
  { status: "loading" } | { status: "failed" } | { status: "ready"; pdf: PDFDocumentProxy };

/** The first pages of a PDF, drawn as pictures: nothing in the file runs. */
export default function PdfPreview({ url, name }: { url: string; name: string }) {
  const { t } = useTranslation();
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

  if (loaded.status === "loading") return <Skeleton className="h-80" />;
  if (loaded.status === "failed") {
    return (
      <p role="alert" className="text-[13px] text-danger">
        {t("files.preview.failed")}
      </p>
    );
  }
  const pages = Math.min(loaded.pdf.numPages, MAX_PAGES);
  return (
    <div
      role="region"
      aria-label={name}
      tabIndex={0}
      className="grid max-h-[60dvh] gap-3 overflow-y-auto rounded-control bg-field p-3"
    >
      {Array.from({ length: pages }, (_, index) => (
        <PdfPage key={index} pdf={loaded.pdf} number={index + 1} total={loaded.pdf.numPages} />
      ))}
      {loaded.pdf.numPages > pages && (
        <p className="text-center text-[13px]">
          {t("files.preview.morePages", { shown: pages, total: loaded.pdf.numPages })}
        </p>
      )}
    </div>
  );
}

interface PdfPageProps {
  pdf: PDFDocumentProxy;
  number: number;
  total: number;
}

function PdfPage({ pdf, number, total }: PdfPageProps) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancel: (() => void) | undefined;
    let current = true;
    void pdf.getPage(number).then((page) => {
      const element = canvas.current;
      if (!current || !element) return;
      const natural = page.getViewport({ scale: 1 });
      const scale = (element.parentElement!.clientWidth / natural.width) * window.devicePixelRatio;
      const viewport = page.getViewport({ scale: Math.min(scale, MAX_SCALE) });
      element.width = viewport.width;
      element.height = viewport.height;
      const task = page.render({ canvas: element, viewport });
      cancel = () => task.cancel();
      // Cancelling rejects the promise; that is expected when the dialog closes.
      task.promise.catch(() => undefined);
    });
    return () => {
      current = false;
      cancel?.();
    };
  }, [pdf, number]);
  return (
    <div>
      <canvas
        ref={canvas}
        role="img"
        aria-label={t("files.preview.page", { page: number, total })}
        className="w-full rounded-sm bg-white shadow-tab"
      />
    </div>
  );
}
