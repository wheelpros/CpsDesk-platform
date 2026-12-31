import { Printer } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import type { ReadableContract } from "../page/readable-contract";
import { PrintSheet } from "./print-sheet";

/** Opens the browser's print window with the contract alone, where it can be saved as a PDF. */
export function PrintButton({ contract }: { contract: ReadableContract }) {
  const { t } = useTranslation();
  const [printing, setPrinting] = useState(false);
  // A contract signed on paper is its own PDF, which is downloaded as it is.
  if (contract.source === "paper") return null;
  return (
    <>
      <Button
        variant="secondary"
        disabled={printing}
        aria-busy={printing}
        onClick={() => setPrinting(true)}
      >
        <Printer aria-hidden />
        {t("contracts.page.print")}
      </Button>
      {printing && <PrintSheet contract={contract} onDone={() => setPrinting(false)} />}
    </>
  );
}
