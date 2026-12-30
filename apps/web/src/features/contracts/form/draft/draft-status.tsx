import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { SaveStatus } from "@/shared/ui/save-status";
import type { ContractDraftState } from "./use-contract-draft";

/** With the buttons, in a line over them on a phone: that everything typed is kept. */
export function DraftStatus({ work }: { work: ContractDraftState }) {
  return (
    <span className="max-tablet:order-first max-tablet:min-h-5 max-tablet:basis-full">
      <SaveStatus state={work.state} onRetry={() => void work.flush().catch(() => undefined)} />
    </span>
  );
}

interface DraftProblemProps {
  work: ContractDraftState;
  /** Starts again from what is saved now. */
  onReload: () => void;
}

/** Why what is typed isn't being saved, with the way on. */
export function DraftProblem({ work, onReload }: DraftProblemProps) {
  const { t } = useTranslation();
  if (!work.error) return null;
  if (!work.isStale) return <FormAlert>{errorMessage(work.error, t)}</FormAlert>;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control bg-danger-soft px-4 py-3">
      <p role="alert" className="flex-1 text-[13px] text-danger">
        {t("contracts.form.stale.body")}
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => {
          work.close();
          onReload();
        }}
      >
        {t("contracts.form.stale.reload")}
      </Button>
    </div>
  );
}
