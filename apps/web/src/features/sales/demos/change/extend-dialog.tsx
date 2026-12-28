import { zodResolver } from "@hookform/resolvers/zod";
import { DEMO_DAYS_USUAL, type DemoLink } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { toast } from "@/shared/ui/sonner";
import { DaysField } from "../create/days-field";
import { extendForm, type ExtendForm } from "../create/demo-form";
import { demoError } from "../demo-error";
import { demosApi } from "../demos-api";
import { useDemoChange } from "../use-demo-change";
import { WhoseDemo } from "./whose-demo";

interface ExtendDialogProps {
  demo: DemoLink;
  onClose: () => void;
}

/** Adds days to a demo, or opens one again that ended or was stopped. */
export function ExtendDialog({ demo, onClose }: ExtendDialogProps) {
  const { t } = useTranslation();
  const isOver = demo.state === "ended" || demo.state === "stopped";
  const form = useForm<ExtendForm>({
    resolver: zodResolver(extendForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { days: DEMO_DAYS_USUAL },
  });
  const extend = useDemoChange(
    (input: ExtendForm) => demosApi.extend(demo.id, input),
    () => {
      toast.success(t("sales.demos.extend.done"));
      onClose();
    },
  );
  return (
    <FormDialog
      title={t("sales.demos.extend.action")}
      description={t(isOver ? "sales.demos.extend.again" : "sales.demos.extend.more")}
      submitLabel={t("sales.demos.extend.action")}
      changed={form.formState.isDirty}
      pending={extend.isPending}
      error={extend.isError && demoError(extend.error, t)}
      onSubmit={form.handleSubmit((values) => extend.mutate(values))}
      onClose={onClose}
    >
      <WhoseDemo demo={demo} />
      <DaysField
        label={t("sales.demos.extend.days")}
        error={form.formState.errors.days}
        field={form.register("days", { valueAsNumber: true })}
      />
    </FormDialog>
  );
}
