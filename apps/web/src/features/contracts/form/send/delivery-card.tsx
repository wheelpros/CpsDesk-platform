import { useTranslation } from "react-i18next";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { contractProblem } from "../../actions/contract-problem";
import { DeliveryFields } from "./delivery-fields";
import type { DeliveryState } from "./use-delivery";

/** The last things to settle before a contract goes to its client. */
export function DeliveryCard({ state }: { state: DeliveryState }) {
  const { t } = useTranslation();
  const { signers, delivery, change, senderId, error } = state;
  if (signers.isPending) return <Skeleton className="h-96 rounded-panel" />;
  if (!signers.data) {
    return <LoadFailure error={signers.error} onRetry={() => void signers.refetch()} />;
  }
  return (
    <FormCard id="contract-delivery" title={t("contracts.form.send.card")}>
      {!signers.data.client.length && (
        <FormAlert>{t("contracts.form.send.noClientSigner")}</FormAlert>
      )}
      <DeliveryFields
        delivery={delivery}
        onChange={change}
        signers={signers.data}
        senderId={senderId}
      />
      {error && <FormAlert>{contractProblem(error, t)}</FormAlert>}
    </FormCard>
  );
}
