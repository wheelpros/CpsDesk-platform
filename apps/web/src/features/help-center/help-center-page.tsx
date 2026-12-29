import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { PageHeader } from "@/shared/ui/page-header";
import { ContactOptions } from "./contact-options";

/** Where a client finds help from the agency. */
export function HelpCenterPage() {
  const { t } = useTranslation();
  const name = isolate(useAgencyName());
  return (
    <section>
      <PageHeader title={t("nav.help")} description={t("helpCenter.subtitle", { name })} />
      <ContactOptions />
    </section>
  );
}
