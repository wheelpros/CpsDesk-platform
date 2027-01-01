import { aboutBlanks, type ContractSummary } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { toast } from "@/shared/ui/sonner";
import { contractsApi } from "../data/contracts-api";
import { contractQuery, useRefreshContracts } from "../data/contracts-queries";
import { PriceField } from "../form/parts/basics/price-field";
import { TitleField } from "../form/parts/basics/title-field";
import { TypeField } from "../form/parts/basics/type-field";
import { DateFields } from "../form/parts/date-fields";
import { isMarkedIn } from "../form/parts/form-part";
import { contractProblem } from "./contract-problem";

type Details = Pick<ContractSummary, "title" | "type" | "price" | "startsOn" | "endsOn">;

interface CorrectContractDialogProps {
  contract: Details & Pick<ContractSummary, "id" | "version">;
  onClose: () => void;
}

/** What was typed about a contract signed on paper. The signed PDF itself can't change. */
export function CorrectContractDialog({ contract, onClose }: CorrectContractDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const refresh = useRefreshContracts();
  const [change, setChange] = useState<Partial<Details>>({});
  const [isChecked, setChecked] = useState(false);
  const { id, version } = contract;
  const { title, type, price, startsOn, endsOn } = { ...contract, ...change };
  const edit = (next: Partial<Details>) => setChange((current) => ({ ...current, ...next }));
  const blanks = aboutBlanks({ title, startsOn, endsOn });
  const marked = isChecked ? blanks : [];

  const saving = useMutation({
    mutationFn: (dates: { startsOn: string; endsOn: string }) =>
      contractsApi.correct(id, { title: title.trim(), type, price, version, ...dates }),
    onSuccess: async (saved) => {
      queryClient.setQueryData(contractQuery(id).queryKey, saved);
      toast.success(t("contracts.toast.corrected"));
      onClose();
      await refresh();
    },
  });

  function submit() {
    setChecked(true);
    if (!blanks.length && startsOn && endsOn) saving.mutate({ startsOn, endsOn });
  }

  return (
    <FormDialog
      className="max-w-140"
      title={t("contracts.correct.action")}
      description={t("contracts.correct.body")}
      submitLabel={t("shared.save")}
      changed={Object.keys(change).length > 0}
      pending={saving.isPending}
      error={saving.isError && contractProblem(saving.error, t)}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onClose={onClose}
    >
      <TitleField
        value={title}
        onChange={(next) => edit({ title: next })}
        isMissing={isMarkedIn(marked, "title")}
      />
      <div className="grid gap-4 tablet:grid-cols-2">
        <TypeField value={type} onChange={(next) => edit({ type: next })} />
        <PriceField value={price} onChange={(next) => edit({ price: next })} />
      </div>
      <DateFields
        startsOn={startsOn}
        endsOn={endsOn}
        onChange={edit}
        marked={{
          startsOn: isMarkedIn(marked, "startsOn"),
          endsOn: isMarkedIn(marked, "endsOn"),
        }}
      />
    </FormDialog>
  );
}
