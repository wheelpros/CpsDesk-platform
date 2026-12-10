import { REPORT_ACTIVITY_LIMIT } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useOpenItem } from "@/shared/hooks/use-open-item";
import { Button } from "@/shared/ui/button";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { toast } from "@/shared/ui/sonner";
import { ActivityEditor } from "./activity-editor";
import {
  activityValuesOf,
  blankActivity,
  isBlank,
  type Planned,
  type WithActivities,
} from "../activity-values";

interface ActivityListProps {
  withWork: boolean;
  /** The step it stands in, beside the tools. */
  heading?: ReactNode;
  /** Ways to bring in several activities at once, such as a template. */
  tools?: (add: (activities: readonly Planned[]) => void) => ReactNode;
}

/** A form's activities in order, one open at a time, with a button to add another. */
export function ActivityList({ withWork, heading, tools }: ActivityListProps) {
  const { t } = useTranslation();
  const form = useFormContext<WithActivities>();
  const list = useFieldArray({ control: form.control, name: "activities", keyName: "key" });
  const opened = useOpenItem(form.formState.errors.activities);
  const addButton = useRef<HTMLButtonElement>(null);
  const total = list.fields.length;
  const full = total >= REPORT_ACTIVITY_LIMIT;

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
  const remove = (index: number) => {
    list.remove(index);
    opened.removed(index);
    addButton.current?.focus();
    toast.warning(t("reports.activity.removed"));
  };

  return (
    <div className="grid gap-5">
      {heading && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {heading}
          {tools && <div className="flex flex-wrap gap-2">{tools(addAll)}</div>}
        </div>
      )}
      <FormCard>
        <ol className="grid gap-3">
          {list.fields.map((activity, index) => (
            <ActivityEditor
              key={activity.key}
              index={index}
              total={total}
              withWork={withWork}
              open={opened.open === index}
              onToggle={() => opened.toggle(index)}
              onMove={(to) => {
                list.move(index, to);
                opened.moved(index, to);
              }}
              onRemove={() => remove(index)}
            />
          ))}
        </ol>
        <Button
          ref={addButton}
          type="button"
          variant="secondary"
          disabled={full}
          onClick={() => {
            list.append(blankActivity());
            opened.show(total);
          }}
          className="justify-self-start"
        >
          <Plus aria-hidden />
          {t("reports.activity.add")}
        </Button>
        {full && (
          <p className="text-xs text-ink-muted">
            {t("reports.activity.full", { max: REPORT_ACTIVITY_LIMIT })}
          </p>
        )}
      </FormCard>
    </div>
  );
}
