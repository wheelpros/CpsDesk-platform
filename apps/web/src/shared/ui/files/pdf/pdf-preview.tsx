import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Skeleton } from "@/shared/ui/skeleton";
import { PdfPage } from "./pdf-page";
import { usePdf } from "./use-pdf";

/** Enough to know what a document is; the rest is in the download. */
const MAX_PAGES = 20;

interface PdfPreviewProps {
  url: string;
  name: string;
  className?: string;
}

/** The first pages of a PDF, drawn as pictures: nothing in the file runs. */
export default function PdfPreview({ url, name, className }: PdfPreviewProps) {
  const { t } = useTranslation();
  const loaded = usePdf(url);
  if (loaded.status === "loading") return <Skeleton className="h-80" />;
  if (loaded.status === "failed") {
    return (
      <p role="alert" className="text-[13px] text-danger">
        {t("files.preview.failed")}
      </p>
    );
  }
  const total = loaded.pdf.numPages;
  const pages = Math.min(total, MAX_PAGES);
  return (
    <div
      role="region"
      aria-label={name}
      tabIndex={0}
      className={cn(
        "grid max-h-[60dvh] gap-3 overflow-y-auto rounded-control bg-field p-3",
        className,
      )}
    >
      {Array.from({ length: pages }, (_, index) => (
        <PdfPage key={index} pdf={loaded.pdf} number={index + 1} total={total} />
      ))}
      {total > pages && (
        <p className="text-center text-[13px]">
          {t("files.preview.morePages", { shown: pages, total })}
        </p>
      )}
    </div>
  );
}
