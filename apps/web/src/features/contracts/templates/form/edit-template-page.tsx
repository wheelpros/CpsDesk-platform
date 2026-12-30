import type { ContractTemplate } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { contractsApi } from "../../data/contracts-api";
import { contractTemplatesQuery } from "../../data/contracts-queries";
import { DeleteTemplateButton } from "./delete-template-button";
import { TemplateForm } from "./template-form";
import { TemplatePage, useTemplateSaved } from "./template-page";

export function EditTemplatePage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/documents/contracts/templates/$id" });
  const templates = useQuery({ ...contractTemplatesQuery, ...TO_EDIT });
  const template = templates.data?.items.find((item) => item.id === id);
  return (
    <TemplatePage title={t("contracts.templates.edit")}>
      {templates.error && !templates.data ? (
        <LoadFailure error={templates.error} />
      ) : !templates.isFetchedAfterMount ? (
        <Skeleton className="h-96 rounded-panel" />
      ) : template ? (
        <TemplateEditor key={id} template={template} />
      ) : (
        <LoadFailure status={404} />
      )}
    </TemplatePage>
  );
}

function TemplateEditor({ template }: { template: ContractTemplate }) {
  const onSaved = useTemplateSaved();
  const { id, version, ...rest } = template;
  const [first] = useState(rest);
  return (
    <TemplateForm
      first={first}
      save={(next) => contractsApi.updateTemplate(id, { ...next, version })}
      onSaved={onSaved}
      aside={<DeleteTemplateButton template={template} />}
    />
  );
}
