import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { PageHeader } from "@/shared/ui/page-header";
import { CommonQuestions } from "./common-questions";
import { ContactOptions } from "./contact-options";

/** Where a client finds help from the agency: its answers first, then the ways to reach it. */
export function HelpCenterPage() {
  const { t } = useTranslation();
  const name = isolate(useAgencyName());
  return (
    <section>
      <PageHeader title={t("nav.help")} description={t("helpCenter.subtitle", { name })} />
      <div className="grid gap-6">
        <CommonQuestions />
        <ContactOptions />
      </div>
    </section>
  );
}
