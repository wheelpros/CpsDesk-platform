import { ArrowRight, Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import type { DeliveryState } from "./use-delivery";

interface FinishButtonProps {
  isComplete: boolean;
  /** Opens the first question that still misses an answer. */
  onFillIn: () => void;
  delivery: DeliveryState;
}

/** Sends the contract, or leads to what is left to write while it can't go. */
export function FinishButton({ isComplete, onFillIn, delivery }: FinishButtonProps) {
  const { t } = useTranslation();
  if (!isComplete) {
    return (
      <Button key="fill-in" type="button" onClick={onFillIn}>
        {t("contracts.form.send.finish")}
        <ArrowRight aria-hidden className="rtl:-scale-x-100" />
      </Button>
    );
  }
  return (
    <Button
      key="send"
      type="button"
      onClick={delivery.send}
      disabled={delivery.isSending || !delivery.canSend}
      aria-busy={delivery.isSending}
    >
      <Send aria-hidden className="rtl:-scale-x-100" />
      {t("contracts.form.send.submit")}
    </Button>
  );
}
