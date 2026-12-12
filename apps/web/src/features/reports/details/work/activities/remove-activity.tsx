import type { ReportActivity } from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { reportsApi } from "../../../reports-api";
import type { ReportSaves } from "../saves/use-report-saves";

interface RemoveActivityProps {
  reportId: string;
  activity: ReportActivity;
  number: number;
  saves: ReportSaves;
}

/** Takes back an activity its author added. */
export function RemoveActivity({ reportId, activity, number, saves }: RemoveActivityProps) {
  const { t } = useTranslation();
  const label = t("reports.activity.remove", { number });
  const remove = () => {
    // What was typed in it goes with it.
    saves.stopTyping(activity.id);
    saves.save({
      part: activity.id,
      run: () => reportsApi.removeActivity(reportId, activity.id),
      onSaved: () => toast.warning(t("reports.activity.removed")),
    });
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={remove}
    >
      <Trash2 aria-hidden className="text-danger" />
    </Button>
  );
}
