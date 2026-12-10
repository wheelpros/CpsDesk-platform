import { REPORT_ACTIVITY_LIMIT } from "@cpsdesk/contracts";
import { useFieldArray, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useOpenItem } from "@/shared/hooks/use-open-item";
import { toast } from "@/shared/ui/sonner";
import {
  activityValuesOf,
  blankActivity,
  isBlank,
  type Planned,
  type WithActivities,
} from "../activity-values";

/** A form's activities and which one is open, kept together as they are added, moved and removed. */
export function useActivityList() {
  const { t } = useTranslation();
  const form = useFormContext<WithActivities>();
  const list = useFieldArray({ control: form.control, name: "activities", keyName: "key" });
  const opened = useOpenItem(form.formState.errors.activities);

  /** Empty lines make way for what is brought in; what doesn't fit is left out. */
  const addAll = (activities: readonly Planned[]) => {
    const kept = form.getValues("activities").filter((activity) => !isBlank(activity));
    const added = activities.map((activity) => activityValuesOf(activity));
    if (kept.length + added.length > REPORT_ACTIVITY_LIMIT) {
      toast.warning(t("reports.activity.full", { max: REPORT_ACTIVITY_LIMIT }));
    }
    list.replace([...kept, ...added].slice(0, REPORT_ACTIVITY_LIMIT));
    form.clearErrors("activities");
    opened.closed();
  };

  return {
    activities: list.fields,
    isFull: list.fields.length >= REPORT_ACTIVITY_LIMIT,
    isOpen: (index: number) => opened.open === index,
    toggle: opened.toggle,
    addAll,
    addBlank: () => {
      list.append(blankActivity());
      opened.show(list.fields.length);
    },
    move: (from: number, to: number) => {
      list.move(from, to);
      opened.moved(from, to);
    },
    remove: (index: number) => {
      list.remove(index);
      opened.removed(index);
      toast.warning(t("reports.activity.removed"));
    },
  };
}
