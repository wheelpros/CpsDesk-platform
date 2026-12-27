import { zodResolver } from "@hookform/resolvers/zod";
import { DEMO_DAYS_USUAL, type DemoRequest, type SentDemo } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { demoError } from "../demo-error";
import { demosApi } from "../demos-api";
import { useDemoChange } from "../use-demo-change";
import { DemoFields } from "./demo-fields";
import { demoForm, type DemoForm } from "./demo-form";

interface CreateDemoDialogProps {
  /** The one it answers; none for someone who didn't use the website's form. */
  request?: DemoRequest;
  onMade: (made: SentDemo) => void;
  onClose: () => void;
}

export function CreateDemoDialog({ request, onMade, onClose }: CreateDemoDialogProps) {
  const { t } = useTranslation();
  const form = useForm<DemoForm>({
    resolver: zodResolver(demoForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: {
      visitorName: request?.name ?? "",
      company: request?.company ?? "",
      email: request?.email ?? "",
      businessType: request?.businessType ?? undefined,
      days: DEMO_DAYS_USUAL,
    },
  });
  const create = useDemoChange(
    (demo: DemoForm) => (request ? demosApi.createFor(request.id, demo) : demosApi.create(demo)),
    onMade,
  );
  return (
    <FormDialog
      title={t(request ? "sales.requests.createDemo" : "sales.demos.new")}
      description={t(request ? "sales.demos.form.fromRequest" : "sales.demos.form.byHand")}
      submitLabel={t("sales.demos.form.submit")}
      changed={form.formState.isDirty}
      pending={create.isPending}
      error={create.isError && demoError(create.error, t, "sales.requests.gone")}
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      onClose={onClose}
      className="max-w-160"
    >
      <DemoFields form={form} />
    </FormDialog>
  );
}
