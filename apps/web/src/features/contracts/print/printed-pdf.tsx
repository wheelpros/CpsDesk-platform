import { useEffect, useRef } from "react";
import { PdfPage } from "@/shared/ui/files/pdf/pdf-page";
import { usePdf } from "@/shared/ui/files/pdf/use-pdf";

interface PrintedPdfProps {
  url: string;
  onDrawn: () => void;
  onFailed: () => void;
}

/** Every page of the agency's PDF, one to a sheet. */
export default function PrintedPdf({ url, onDrawn, onFailed }: PrintedPdfProps) {
  const loaded = usePdf(url);
  const drawn = useRef(0);
  const hasFailed = loaded.status === "failed";
  useEffect(() => {
    if (hasFailed) onFailed();
  }, [hasFailed, onFailed]);
  if (loaded.status !== "ready") return null;
  const total = loaded.pdf.numPages;
  const count = () => {
    drawn.current += 1;
    if (drawn.current === total) onDrawn();
  };
  return Array.from({ length: total }, (_, index) => (
    <div key={index} className="break-after-page">
      <PdfPage pdf={loaded.pdf} number={index + 1} total={total} onDrawn={count} />
    </div>
  ));
}
