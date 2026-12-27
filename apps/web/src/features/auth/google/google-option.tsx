import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";

/** "or", then a way in with Google, when the agency offers it. */
export function GoogleOption({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const agency = useAgency();
  if (!agency.signInMethods.includes("google")) return null;
  return (
    <>
      <p className="my-6 flex items-center gap-3 text-sm text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t("auth.or")}
      </p>
      {children}
    </>
  );
}
