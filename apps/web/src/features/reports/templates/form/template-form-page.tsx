import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { reportOptionsQuery, reportTemplatesQuery, TO_EDIT } from "../../reports-queries";
import { TemplateForm } from "./template-form";

export function NewTemplatePage() {
  return <TemplatePage title="reports.templates.new" />;
}

export function EditTemplatePage() {
  const { id } = useParams({ from: "/app/activity-reports/templates/$id/edit" });
  return <TemplatePage title="reports.templates.editTitle" templateId={id} />;
}

function TemplatePage({ title, templateId }: { title: string; templateId?: string }) {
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

/** The form once the viewer's rights, and the template being edited, are in. */
function TemplateLoader({ templateId }: { templateId?: string }) {
  const options = useQuery(reportOptionsQuery);
  const manages = options.data?.can.manageTemplates;
  const templates = useQuery({
    ...reportTemplatesQuery,
    ...TO_EDIT,
    enabled: Boolean(templateId && manages),
  });
  if (manages === false) return <LoadFailure status={403} />;
  const failed = (!options.data && options.error) || templates.error;
  if (failed) return <LoadFailure error={failed} />;
  if (!options.data || (templateId && !templates.isFetchedAfterMount)) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  if (!templateId) return <TemplateForm />;
  const template = templates.data?.items.find(({ id }) => id === templateId);
  return template ? <TemplateForm template={template} /> : <LoadFailure status={404} />;
}
