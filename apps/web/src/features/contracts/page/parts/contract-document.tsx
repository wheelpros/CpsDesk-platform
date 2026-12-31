import type { ContractFile } from "@cpsdesk/contracts";
import { Download, FileText } from "lucide-react";
import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { ContractPaper } from "../../paper/contract-paper";
import { SignatureSheet } from "../../paper/signatures/signature-sheet";
import { paperOf, type ReadableContract } from "../readable-contract";

const PdfPreview = lazy(() => import("@/shared/ui/files/pdf/pdf-preview"));

/** What was agreed: the contract written here, or the PDF that holds it. */
export function ContractDocument({ contract }: { contract: ReadableContract }) {
  const { t } = useTranslation();
  const { file, source, text } = contract;
  if (file) {
    return (
      <Card aria-label={t("contracts.page.contract")}>
        <div className="grid gap-4 px-4 py-5 tablet:px-6">
          {source === "paper" && <p>{t("contracts.page.onPaper")}</p>}
          <FileRow file={file} />
          <Suspense fallback={<Skeleton className="h-80" />}>
            <PdfPreview url={file.previewUrl} name={file.name} className="max-h-[80dvh]" />
          </Suspense>
          {source === "pdf" && (
            <>
              <p className="text-[13px] text-ink-muted">{t("contracts.page.pdfSignatures")}</p>
              <SignatureSheet contract={contract} />
            </>
          )}
        </div>
      </Card>
    );
  }
  if (!text) return null;
  return (
    <Card aria-label={t("contracts.page.contract")}>
      <ContractPaper
        contract={paperOf(contract, text)}
        className="px-4.5 py-5.5 tablet:px-10 tablet:py-9"
      />
    </Card>
  );
}

function FileRow({ file }: { file: ContractFile }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3 rounded-control bg-field px-3.5 py-2">
      <FileText aria-hidden className="size-5 shrink-0 text-ink-muted" />
      <span className="flex min-w-0 flex-1 text-sm font-bold">
        <bdi className="truncate">{file.name}</bdi>
      </span>
      <a
        href={file.downloadUrl}
        download
        aria-label={t("files.download", { name: isolate(file.name) })}
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
      >
        <Download aria-hidden />
      </a>
    </div>
  );
}
