import { CONTRACT_CHANGES_MAX_LENGTH, type MyContract } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormField } from "@/shared/ui/form-field";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { contractProblem } from "../actions/contract-problem";
import { myContractsApi } from "../data/contracts-api";
import { useRefreshContracts } from "../data/contracts-queries";

interface AskChangesProps {
  contract: MyContract;
  onClose: () => void;
}

/** Sends the contract back to the agency with what should change. */
export function AskChanges({ contract, onClose }: AskChangesProps) {
  const { t } = useTranslation();
  const refresh = useRefreshContracts();
  const [note, setNote] = useState("");
  const [isChecked, setChecked] = useState(false);
  const asking = useMutation({
    mutationFn: () =>
      myContractsApi.askChanges(contract.id, { version: contract.version, note: note.trim() }),
    onSuccess: async () => {
      toast.success(t("contracts.toast.changesAsked"));
      await refresh();
    },
  });
  const isEmpty = !note.trim();
  return (
    <form
      noValidate
      className="grid gap-4.5"
      onSubmit={(event) => {
        event.preventDefault();
        setChecked(true);
        if (!isEmpty) asking.mutate();
      }}
    >
      <FormField
        label={t("contracts.askChanges.label")}
        error={isChecked && isEmpty ? t("contracts.form.writeThis") : undefined}
      >
        {({ id, describedBy, isInvalid }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={4}
            autoFocus
            maxLength={CONTRACT_CHANGES_MAX_LENGTH}
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
      </FormField>
      {asking.isError && <FormAlert>{contractProblem(asking.error, t)}</FormAlert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={asking.isPending} aria-busy={asking.isPending}>
          <Send aria-hidden className="rtl:-scale-x-100" />
          {t("contracts.askChanges.submit")}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          {t("shared.cancel")}
        </Button>
      </div>
    </form>
  );
}
