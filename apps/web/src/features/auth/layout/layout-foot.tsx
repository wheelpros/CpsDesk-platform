import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { SupportLine } from "./support-line";

/** What every signed-out page ends with: where to ask for help, and the copyright line. */
export function LayoutFoot() {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  return (
    <>
      <SupportLine />
      <p className="mt-6.5 text-center text-[11px] font-bold tracking-[0.4px] text-ink-muted uppercase">
        {t("auth.copyright", { year: new Date().getFullYear(), name: agencyName })}
      </p>
    </>
  );
}
