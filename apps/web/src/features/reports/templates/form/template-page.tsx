import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { TemplateLoader } from "./template-loader";

export function TemplatePage({ title, templateId }: { title: string; templateId?: string }) {
  const { t } = useTranslation();
  return (
    <section>
      <PageHeader
        title={t(title)}
        description={t("reports.templates.formSubtitle")}
        back={{
          to: "/activity-reports",
          search: { tab: "templates" },
          label: t("reports.back.templates"),
        }}
      />
      <TemplateLoader templateId={templateId} />
    </section>
  );
}
