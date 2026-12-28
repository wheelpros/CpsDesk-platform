import type { DemoRequest } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { requestsApi } from "../requests-api";
import { useRequestChange } from "../use-request-change";

interface DeleteRequestDialogProps {
  request: DemoRequest;
  onClose: () => void;
  onDeleted: () => void;
}

/** For good, with the note, so it is typed out. */
export function DeleteRequestDialog({ request, onClose, onDeleted }: DeleteRequestDialogProps) {
  const { t } = useTranslation();
  const removal = useRequestChange(requestsApi.remove, () => {
    toast.warning(t("sales.requests.delete.done"));
    onDeleted();
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("sales.requests.delete.title")}
      description={t("sales.requests.delete.body", { name: isolate(request.name) })}
      confirmLabel={t("sales.requests.delete.action")}
      cancelLabel={t("shared.cancel")}
      word="DELETE"
      wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate(request.id)}
    />
  );
}
