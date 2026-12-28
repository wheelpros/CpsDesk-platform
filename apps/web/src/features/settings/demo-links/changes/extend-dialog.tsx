import { zodResolver } from "@hookform/resolvers/zod";
import type { DemoLink } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { toast } from "@/shared/ui/sonner";
import { demoLinksApi } from "../demo-links-api";
import { DaysField } from "../form/days-field";
import { extendLinkForm, type ExtendLinkForm } from "../form/link-form-schema";
import { demoLinkError } from "./demo-link-error";
import { useDemoLinkChange } from "./use-demo-link-change";
import { WhoseDemo } from "./whose-demo";

interface ExtendDialogProps {
  link: DemoLink;
  usualDays: number;
  onClose: () => void;
}

/** Adds days to a demo, or opens one again that ended or was stopped. */
export function ExtendDialog({ link, usualDays, onClose }: ExtendDialogProps) {
  const { t } = useTranslation();
  const isOver = link.state === "ended" || link.state === "stopped";
  const form = useForm<ExtendLinkForm>({
    resolver: zodResolver(extendLinkForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { days: usualDays },
  });
  const extend = useDemoLinkChange(
    (input: ExtendLinkForm) => demoLinksApi.extend(link.id, input),
    () => {
      toast.success(t("settings.demoLinks.extend.done"));
      onClose();
    },
  );
  return (
    <FormDialog
      title={t("settings.demoLinks.extend.action")}
      description={t(isOver ? "settings.demoLinks.extend.again" : "settings.demoLinks.extend.more")}
      submitLabel={t("settings.demoLinks.extend.action")}
      changed={form.formState.isDirty}
      pending={extend.isPending}
      error={extend.isError && demoLinkError(extend.error, t)}
      onSubmit={form.handleSubmit((values) => extend.mutate(values))}
      onClose={onClose}
    >
      <WhoseDemo link={link} />
      <DaysField
        label={t("settings.demoLinks.extend.days")}
        error={form.formState.errors.days}
        field={form.register("days", { valueAsNumber: true })}
      />
    </FormDialog>
  );
}
