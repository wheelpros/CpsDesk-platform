import { useParams } from "@tanstack/react-router";
import { TemplatePage } from "./template-page";

export function EditTemplatePage() {
  const { id } = useParams({ from: "/app/activity-reports/templates/$id/edit" });
  return <TemplatePage title="reports.templates.editTitle" templateId={id} />;
}
