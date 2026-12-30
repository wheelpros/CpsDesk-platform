import type { ContractSummary } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { contractsApi } from "../data/contracts-api";
import { useRefreshContracts } from "../data/contracts-queries";
import { useContractTitle } from "../look/use-contract-title";
import { contractProblem } from "./contract-problem";

const WORD = "DELETE";

interface DeleteContractDialogProps {
  contract: Pick<ContractSummary, "id" | "title" | "version" | "status">;
  open: boolean;
  onClose: () => void;
  /** Leaves the contract's own page before its data is refreshed. */
  onDeleted?: () => void;
}

/** A draft nobody has seen, or paper uploaded by mistake. Permanent, so it's typed out. */
export function DeleteContractDialog(props: DeleteContractDialogProps) {
  const { contract, open, onClose, onDeleted } = props;
  const { t } = useTranslation();
  const refresh = useRefreshContracts();
  const named = { title: isolate(useContractTitle()(contract)) };
  const words = contract.status === "draft" ? "contracts.delete.draft" : "contracts.delete.paper";
  const removal = useMutation({
    mutationFn: () =>
      contractsApi.remove(contract.id, { confirm: WORD, version: contract.version }),
    onSuccess: async () => {
      toast.warning(t("contracts.toast.deleted", named));
      onClose();
      onDeleted?.();
      await refresh();
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        removal.reset();
        onClose();
      }}
      title={t(`${words}.title`)}
      description={t("contracts.delete.body", named)}
      confirmLabel={t(`${words}.action`)}
      cancelLabel={t("shared.cancel")}
      word={WORD}
      wordLabel={t("shared.typeToConfirm", { word: WORD })}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      {removal.isError && (
        <FormAlert variant="inline">{contractProblem(removal.error, t)}</FormAlert>
      )}
    </ConfirmDialog>
  );
}
