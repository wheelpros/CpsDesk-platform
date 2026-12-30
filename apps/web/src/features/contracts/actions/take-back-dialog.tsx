import type { ContractDetail } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { contractsApi } from "../data/contracts-api";
import { useRefreshContracts } from "../data/contracts-queries";
import { contractProblem } from "./contract-problem";

interface TakeBackDialogProps {
  contract: ContractDetail;
  open: boolean;
  onClose: () => void;
}

/** Until the client has signed, the text can be opened again. The client can't see it meanwhile. */
export function TakeBackDialog({ contract, open, onClose }: TakeBackDialogProps) {
  const { t } = useTranslation();
  const refresh = useRefreshContracts();
  const takingBack = useMutation({
    mutationFn: () => contractsApi.takeBack(contract.id, { version: contract.version }),
    onSuccess: async () => {
      toast.warning(t("contracts.toast.takenBack"));
      onClose();
      await refresh();
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        takingBack.reset();
        onClose();
      }}
      variant="primary"
      title={t("contracts.takeBack.title")}
      description={t("contracts.takeBack.body", { client: isolate(contract.client.name) })}
      confirmLabel={t("contracts.takeBack.action")}
      cancelLabel={t("shared.cancel")}
      pending={takingBack.isPending}
      onConfirm={() => takingBack.mutate()}
    >
      {takingBack.isError && (
        <FormAlert variant="inline">{contractProblem(takingBack.error, t)}</FormAlert>
      )}
    </ConfirmDialog>
  );
}
