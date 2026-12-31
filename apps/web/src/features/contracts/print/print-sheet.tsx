import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { useContractTitle } from "../look/use-contract-title";
import { paperOf, type ReadableContract } from "../page/readable-contract";
import { ContractPaper } from "../paper/contract-paper";
import { SignatureSheet } from "../paper/signatures/signature-sheet";
import { useTextsIn } from "../wording/use-texts-in";
import { printAs } from "./print-as";

const PrintedPdf = lazy(() => import("./printed-pdf"));

interface PrintSheetProps {
  contract: ReadableContract;
  /** The print window was closed, or there was nothing to print. */
  onDone: () => void;
}

/** The contract by itself, out of sight until it is printed. styles/print.css hides the rest. */
export function PrintSheet({ contract, onDone }: PrintSheetProps) {
  const { t } = useTranslation();
  const title = useContractTitle()(contract);
  const { file, text, language, reference } = contract;
  const hasTexts = useTextsIn(language) !== null;
  const [isDrawn, setDrawn] = useState(!file);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  const isReady = hasTexts && isDrawn;
  useEffect(() => {
    if (!isReady) return;
    return printAs(`${reference} ${title}`, () => done.current());
  }, [isReady, reference, title]);

  const fail = useCallback(() => {
    toast.error(t("files.preview.failed"));
    done.current();
  }, [t]);

  return createPortal(
    <div data-print-sheet aria-hidden>
      {file ? (
        <>
          <Suspense>
            <PrintedPdf url={file.previewUrl} onDrawn={() => setDrawn(true)} onFailed={fail} />
          </Suspense>
          <SignatureSheet contract={contract} />
        </>
      ) : (
        text && <ContractPaper contract={paperOf(contract, text)} />
      )}
    </div>,
    document.body,
  );
}
