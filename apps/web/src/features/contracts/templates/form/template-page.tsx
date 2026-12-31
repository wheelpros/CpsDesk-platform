import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { toast } from "@/shared/ui/sonner";
import { contractTemplatesQuery } from "../../data/contracts-queries";
import { FormHeading } from "../../form/form-heading";

interface TemplatePageProps {
  title: string;
  children: ReactNode;
}

/** The frame of making and changing a template, for people who may create contracts. */
export function TemplatePage({ title, children }: TemplatePageProps) {
  const { t } = useTranslation();
  if (!useCan()("contracts.create")) return <LoadFailure status={403} />;
  return (
    <section>
      <FormHeading title={title} description={t("contracts.templates.formSubtitle")} />
      {children}
    </section>
  );
}

/** Back to the contracts, with the templates read anew. */
export function useTemplateSaved() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return () => {
    toast.success(t("contracts.toast.templateSaved"));
    void queryClient.invalidateQueries({ queryKey: contractTemplatesQuery.queryKey });
    void navigate({ to: "/documents", search: { tab: "contracts" } });
  };
}
