import type { ContractTemplate } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { contractProblem } from "../../actions/contract-problem";
import { contractsApi } from "../../data/contracts-api";
import { contractTemplatesQuery } from "../../data/contracts-queries";

const WORD = "DELETE";

/** Contracts already made from it keep their wording. */
export function DeleteTemplateButton({ template }: { template: ContractTemplate }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const named = { name: isolate(template.name) };
  const deletion = useMutation({
    mutationFn: () => contractsApi.removeTemplate(template.id),
    onSuccess: async () => {
      toast.warning(t("contracts.templates.delete.done", named));
      setOpen(false);
      await navigate({ to: "/documents", search: { tab: "contracts" }, ignoreBlocker: true });
      await queryClient.invalidateQueries({ queryKey: contractTemplatesQuery.queryKey });
    },
  });
  return (
    <>
      <Button type="button" variant="ghost" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden />
        {t("contracts.templates.delete.action")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) deletion.reset();
          setOpen(next);
        }}
        title={t("contracts.templates.delete.title")}
        description={t("contracts.templates.delete.body", named)}
        confirmLabel={t("contracts.templates.delete.action")}
        cancelLabel={t("shared.cancel")}
        word={WORD}
        wordLabel={t("shared.typeToConfirm", { word: WORD })}
        pending={deletion.isPending}
        onConfirm={() => deletion.mutate()}
      >
        {deletion.isError && (
          <FormAlert variant="inline">{contractProblem(deletion.error, t)}</FormAlert>
        )}
      </ConfirmDialog>
    </>
  );
}
