import { REPORT_ACTIVITY_LIMIT, type ActivityReport } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { AddActivityForm } from "./add-activity-form";

interface AddActivityProps {
  report: ActivityReport;
  onAdded: (activityId: string) => void;
}

/** Lets the author put work nobody planned on the report. */
export function AddActivity({ report, onAdded }: AddActivityProps) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  if (report.activities.length >= REPORT_ACTIVITY_LIMIT) {
    return (
      <p className="text-xs text-ink-muted">
        {t("reports.activity.full", { max: REPORT_ACTIVITY_LIMIT })}
      </p>
    );
  }
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setAdding(true)}
        className="justify-self-start"
      >
        <Plus aria-hidden />
        {t("reports.fill.addOwn")}
      </Button>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent closeLabel={t("shared.cancel")}>
          <DialogHeader>
            <DialogTitle>{t("reports.fill.addTitle")}</DialogTitle>
            <DialogDescription>
              <bdi>{report.title}</bdi>
            </DialogDescription>
          </DialogHeader>
          <AddActivityForm report={report} onAdded={onAdded} onClose={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
