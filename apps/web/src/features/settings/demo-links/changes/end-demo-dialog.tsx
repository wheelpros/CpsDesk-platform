import type { DemoLink } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { demoLinksApi } from "../demo-links-api";
import { demoLinkError } from "./demo-link-error";
import { useDemoLinkChange } from "./use-demo-link-change";
import { WhoseDemo } from "./whose-demo";

/** Stopping can be taken back by giving more time. Deleting can't, so it asks for a word. */
const WAYS = {
  stop: { send: demoLinksApi.stop, word: undefined },
  remove: { send: demoLinksApi.remove, word: "DELETE" },
};

interface EndDemoDialogProps {
  way: keyof typeof WAYS;
  link: DemoLink;
  onClose: () => void;
}

export function EndDemoDialog({ way, link, onClose }: EndDemoDialogProps) {
  const { t } = useTranslation();
  const { send, word } = WAYS[way];
  const end = useDemoLinkChange<string, unknown>(send, () => {
    toast.warning(t(`settings.demoLinks.${way}.done`));
    onClose();
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t(`settings.demoLinks.${way}.title`)}
      description={t(`settings.demoLinks.${way}.body`)}
      confirmLabel={t(`settings.demoLinks.${way}.action`)}
      cancelLabel={t("shared.cancel")}
      word={word}
      wordLabel={word && t("shared.typeToConfirm", { word })}
      pending={end.isPending}
      onConfirm={() => end.mutate(link.id)}
    >
      <WhoseDemo link={link} />
      {end.isError && <FormAlert variant="inline">{demoLinkError(end.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
