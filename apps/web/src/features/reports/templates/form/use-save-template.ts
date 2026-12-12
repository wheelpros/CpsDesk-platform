import type { ReportTemplate } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { reportsApi } from "../../reports-api";
import { reportTemplatesQuery } from "../../reports-queries";
import { templateInputOf, type TemplateValues } from "./template-values";

/** Creates or updates a template, then goes back to the list. */
export function useSaveTemplate(template?: ReportTemplate) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  /** Set before leaving, which the leave check reads before the next render. */
  const saved = useRef(false);
  const mutation = useMutation({
    mutationFn: async (values: TemplateValues) => {
      const input = templateInputOf(values);
      if (!template) return void (await reportsApi.createTemplate(input));
      await reportsApi.updateTemplate(template.id, { ...input, version: template.version });
    },
    onSuccess: async (_, { name }) => {
      toast.success(t("reports.templates.saved", { name: isolate(name) }));
      saved.current = true;
      await queryClient.invalidateQueries({ queryKey: reportTemplatesQuery.queryKey });
      await navigate({ to: "/activity-reports", search: { tab: "templates" } });
    },
  });
  return {
    save: mutation.mutate,
    isPending: mutation.isPending,
    hasSaved: () => saved.current,
    problem: mutation.error
      ? errorMessage(mutation.error, t, {
          403: "errors.noAccess",
          409: "reports.templates.stale",
        })
      : null,
  };
}
