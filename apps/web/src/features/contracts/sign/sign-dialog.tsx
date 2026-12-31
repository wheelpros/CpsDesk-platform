import type { ContractDetail } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormDialog } from "@/shared/ui/form-dialog";
import { contractProblem } from "../actions/contract-problem";
import { SignatureFields } from "./signature-fields";
import { useSignContract } from "./use-sign-contract";
import { useSignatureForm } from "./use-signature-form";

/** The agency's own signature, for the colleague who was asked. */
export function SignDialog({
  contract,
  onClose,
}: {
  contract: ContractDetail;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const signing = useSignContract({ side: "staff", contract, onSigned: onClose });
  const form = useSignatureForm(signing.mutate);
  return (
    <FormDialog
      className="max-w-130"
      title={t("contracts.sign.title")}
      description={t("contracts.sign.help")}
      submitLabel={t("contracts.sign.submit")}
      changed={form.changed}
      pending={signing.isPending}
      error={signing.isError && contractProblem(signing.error, t)}
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
      onClose={onClose}
    >
      <SignatureFields form={form} party={contract.firstParty.name} />
    </FormDialog>
  );
}
