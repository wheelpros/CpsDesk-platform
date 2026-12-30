import { Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormBar } from "@/shared/ui/form-bar";
import { SaveStatus } from "@/shared/ui/save-status";
import type { ReportSaves } from "./saves/use-report-saves";

interface WorkFooterProps {
  saves: ReportSaves;
  /** The report was sent back, and goes to its reviewers again. */
  isFixing: boolean;
  problem: string | null;
  pending: boolean;
  onSend: () => void;
}

/** Whether everything is saved, and the button that sends the report. */
export function WorkFooter({ saves, isFixing, problem, pending, onSend }: WorkFooterProps) {
  const { t } = useTranslation();
  return (
    <>
      {problem && <FormAlert>{problem}</FormAlert>}
      <FormBar
        start={
          <span className="text-[13px] text-ink-muted max-tablet:hidden">
            {t(isFixing ? "reports.fill.fixNote" : "reports.fill.note")}
          </span>
        }
      >
        <SaveStatus state={saves.state} onRetry={saves.retry} />
        <Button onClick={onSend} disabled={pending || saves.state === "failed"} aria-busy={pending}>
          <Send aria-hidden className="rtl:-scale-x-100" />
          {t(isFixing ? "reports.send.again" : "reports.send.action")}
        </Button>
      </FormBar>
    </>
  );
}
