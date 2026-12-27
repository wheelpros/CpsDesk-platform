import { zodResolver } from "@hookform/resolvers/zod";
import type { MadeDemoLink } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { demoLinkError } from "../changes/demo-link-error";
import { useDemoLinkChange } from "../changes/use-demo-link-change";
import { demoLinksApi } from "../demo-links-api";
import { LinkFields } from "./link-fields";
import { newLinkForm, type NewLinkForm } from "./link-form-schema";

interface NewLinkDialogProps {
  usualDays: number;
  onMade: (made: MadeDemoLink) => void;
  onClose: () => void;
}

export function NewLinkDialog({ usualDays, onMade, onClose }: NewLinkDialogProps) {
  const { t } = useTranslation();
  const form = useForm<NewLinkForm>({
    resolver: zodResolver(newLinkForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { visitorName: "", company: "", email: "", days: usualDays },
  });
  const create = useDemoLinkChange(demoLinksApi.create, onMade);
  return (
    <FormDialog
      title={t("settings.demoLinks.new")}
      description={t("settings.demoLinks.form.description")}
      submitLabel={t("settings.demoLinks.form.submit")}
      changed={form.formState.isDirty}
      pending={create.isPending}
      error={create.isError && demoLinkError(create.error, t)}
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <LinkFields form={form} />
    </FormDialog>
  );
}
