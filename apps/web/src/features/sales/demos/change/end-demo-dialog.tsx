import type { DemoLink } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { demoError } from "../demo-error";
import { demosApi } from "../demos-api";
import { useDemoChange } from "../use-demo-change";
import { WhoseDemo } from "./whose-demo";

/** Stopping can be taken back by giving more time. Deleting can't, so it asks for a word. */
const WAYS = {
  stop: { send: demosApi.stop, word: undefined },
  remove: { send: demosApi.remove, word: "DELETE" },
};

interface EndDemoDialogProps {
  way: keyof typeof WAYS;
  demo: DemoLink;
  onClose: () => void;
}

export function EndDemoDialog({ way, demo, onClose }: EndDemoDialogProps) {
  const { t } = useTranslation();
  const { send, word } = WAYS[way];
  const end = useDemoChange<string, unknown>(send, () => {
    toast.warning(t(`sales.demos.${way}.done`));
    onClose();
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t(`sales.demos.${way}.title`)}
      description={t(`sales.demos.${way}.body`)}
      confirmLabel={t(`sales.demos.${way}.action`)}
      cancelLabel={t("shared.cancel")}
      word={word}
      wordLabel={word && t("shared.typeToConfirm", { word })}
      pending={end.isPending}
      onConfirm={() => end.mutate(demo.id)}
    >
      <WhoseDemo demo={demo} />
      {end.isError && <FormAlert variant="inline">{demoError(end.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
