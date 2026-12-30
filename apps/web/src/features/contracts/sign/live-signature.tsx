import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

/** How the typed name will stand in the contract. The field already says it, so it isn't read out. */
export function LiveSignature({ name, party }: { name: string; party: string }) {
  const { t } = useTranslation();
  const typed = name.trim();
  return (
    <div aria-hidden className="grid gap-1 rounded-xl border border-line p-3.5">
      <p
        className={cn(
          "flex min-h-12 items-end border-b-[1.5px] pb-1",
          typed
            ? "border-ink font-signature text-[26px] leading-tight"
            : "border-dashed border-ink-faint text-[13px] font-bold text-warn",
        )}
      >
        {typed ? <bdi>{typed}</bdi> : t("contracts.page.notSigned")}
      </p>
      <span className="text-xs text-ink-muted">
        <bdi>{party}</bdi>
      </span>
    </div>
  );
}
