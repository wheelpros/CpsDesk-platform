import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

const MAX_SCALE = 2;

interface PdfPageProps {
  pdf: PDFDocumentProxy;
  number: number;
  total: number;
  /** Once the page can be seen, for whoever has to wait for all of them. */
  onDrawn?: () => void;
}

/** One page as a picture, as wide as the room it is given. */
export function PdfPage({ pdf, number, total, onDrawn }: PdfPageProps) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawn = useRef(onDrawn);
  useEffect(() => {
    drawn.current = onDrawn;
  });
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
      task.promise.then(
        () => drawn.current?.(),
        () => undefined,
      );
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
        className="w-full rounded-sm bg-white shadow-tab print:shadow-none"
      />
    </div>
  );
}
