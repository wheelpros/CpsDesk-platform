import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";

/** The one time these are shown. Copy and download keep them outside the browser. */
export function RecoveryCodes({ codes, onSaved }: { codes: string[]; onSaved: () => void }) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setIsCopied(true);
    } catch {
      toast.error(t("twoStep.copyFailed"));
    }
  };

  return (
    <div className="grid gap-4">
      <ul
        dir="ltr"
        aria-label={t("twoStep.codesLabel")}
        className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-control bg-canvas p-4 text-center font-bold tabular-nums"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="secondary" onClick={() => void copy()}>
          {isCopied ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span aria-live="polite">{t(isCopied ? "twoStep.copied" : "twoStep.copy")}</span>
        </Button>
        <Button asChild variant="secondary">
          <a
            href={textFile([t("twoStep.fileHeading", { agency: agencyName }), "", ...codes])}
            download="recovery-codes.txt"
          >
            <Download aria-hidden />
            {t("twoStep.download")}
          </a>
        </Button>
      </div>
      <Button type="button" size="lg" className="w-full" onClick={onSaved}>
        {t("twoStep.saved")}
      </Button>
    </div>
  );
}

const textFile = (lines: string[]) =>
  `data:text/plain;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
