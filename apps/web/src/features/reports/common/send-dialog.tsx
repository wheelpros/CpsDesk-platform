import type { ReportActivity } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";

interface SendDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activities: readonly Pick<ReportActivity, "title" | "status">[];
  onSend: () => void;
  pending: boolean;
  problem?: string | null;
}

/** A last look before a report goes to its reviewers, naming what isn't done. */
export function SendDialog(props: SendDialogProps) {
  const { open, onOpenChange, activities, onSend, pending, problem } = props;
  const { t } = useTranslation();
  const left = activities.filter(({ status }) => status !== "done");
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      variant="primary"
      title={t("reports.send.title")}
      description={t(left.length ? "reports.send.notDone" : "reports.send.allDone")}
      confirmLabel={t("reports.send.action")}
      cancelLabel={t("reports.send.keepWorking")}
      pending={pending}
      onConfirm={onSend}
    >
      {left.length > 0 && (
        <ul className="grid max-h-60 list-disc gap-1 overflow-y-auto ps-5 text-[13px]">
          {left.map((activity, index) => (
            <li key={index}>
              <bdi>{activity.title}</bdi>
            </li>
          ))}
        </ul>
      )}
      {problem && <FormAlert>{problem}</FormAlert>}
    </ConfirmDialog>
  );
}
