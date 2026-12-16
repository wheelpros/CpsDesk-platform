import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";

/** The line every signed-out page ends with. */
export function CopyrightLine() {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  return (
    <p className="mt-6.5 text-center text-[11px] font-bold tracking-[0.4px] text-ink-muted uppercase">
      {t("auth.copyright", { year: new Date().getFullYear(), name: agencyName })}
    </p>
  );
}
