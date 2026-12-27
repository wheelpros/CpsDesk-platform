import { zodResolver } from "@hookform/resolvers/zod";
import { DEMO_DAYS_USUAL, type MadeDemoLink } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { demoError } from "../demo-error";
import { demosApi } from "../demos-api";
import { useDemoChange } from "../use-demo-change";
import { DemoFields } from "./demo-fields";
import { demoForm, type DemoForm } from "./demo-form";

interface CreateDemoDialogProps {
  onMade: (made: MadeDemoLink) => void;
  onClose: () => void;
}

export function CreateDemoDialog({ onMade, onClose }: CreateDemoDialogProps) {
  const { t } = useTranslation();
  const form = useForm<DemoForm>({
    resolver: zodResolver(demoForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { visitorName: "", company: "", email: "", days: DEMO_DAYS_USUAL },
  });
  const create = useDemoChange(demosApi.create, onMade);
  return (
    <FormDialog
      title={t("sales.demos.new")}
      description={t("sales.demos.form.byHand")}
      submitLabel={t("sales.demos.form.submit")}
      changed={form.formState.isDirty}
      pending={create.isPending}
      error={create.isError && demoError(create.error, t)}
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <DemoFields form={form} />
    </FormDialog>
  );
}
