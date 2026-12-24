import { useQuery } from "@tanstack/react-query";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { reportOptionsQuery, reportTemplatesQuery } from "../../reports-queries";
import { TemplateForm } from "./template-form";

/** The form once the viewer's rights, and the template being edited, are in. */
export function TemplateLoader({ templateId }: { templateId?: string }) {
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
