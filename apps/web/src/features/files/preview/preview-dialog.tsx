import { Download } from "lucide-react";
import { lazy, Suspense, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { FileArt } from "../file-art";
import type { ShownFile } from "../view/use-file-record";
import { TextPreview } from "./text-preview";

// pdf.js is large, so it only loads when a PDF is opened.
const PdfPreview = lazy(() => import("@/shared/ui/files/pdf/pdf-preview"));

interface PreviewDialogProps {
  file: (ShownFile & { downloadUrl: string }) | null;
  onClose: () => void;
  description: ReactNode;
  /** Who it is shared with, when the reader may change that. */
  children?: ReactNode;
  actions?: ReactNode;
  onDownload?: () => void;
}

/** A file in a pop-up: a look inside when there is one, and the download. */
export function PreviewDialog({
  file,
  onClose,
  description,
  children,
  actions,
  onDownload,
}: PreviewDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onClose()}>
      {file && (
        <DialogContent
          closeLabel={t("shared.close")}
          className="max-w-[min(56rem,calc(100%-2rem))]"
        >
          <DialogHeader>
            <DialogTitle className="wrap-anywhere">
              <bdi>{file.name}</bdi>
            </DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <PreviewBody file={file} />
          {children}
          <DialogFooter>
            {actions}
            <a
              href={file.downloadUrl}
              onClick={onDownload}
              className={buttonVariants()}
              aria-label={t("files.download", { name: file.name })}
            >
              <Download aria-hidden />
              {t("files.downloadShort")}
            </a>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}

function PreviewBody({ file }: { file: ShownFile }) {
  const { t } = useTranslation();
  if (file.preview === "image" && file.previewUrl) {
    return (
      <img
        src={file.previewUrl}
        alt={file.name}
        className="max-h-[60dvh] w-full rounded-control bg-field object-contain"
      />
    );
  }
  if (file.preview === "pdf" && file.previewUrl) {
    return (
      <Suspense fallback={<Skeleton className="h-80" />}>
        <PdfPreview url={file.previewUrl} name={file.name} />
      </Suspense>
    );
  }
  if (file.preview === "text" && file.previewUrl) {
    return <TextPreview url={file.previewUrl} name={file.name} />;
  }
  return (
    <div className="grid justify-items-center gap-3 rounded-control bg-field px-4 py-10 text-center">
      <FileArt file={file} className="size-16 rounded-panel" iconClassName="size-8" />
      <p className="text-[13px]">{t("files.preview.none")}</p>
    </div>
  );
}
