import { REPORT_ACTIVITY_LIMIT } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { Planned } from "../activity-values";
import { ActivityEditor } from "./activity-editor";
import { useActivityList } from "./use-activity-list";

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
  const list = useActivityList();
  const addButton = useRef<HTMLButtonElement>(null);
  const remove = (index: number) => {
    list.remove(index);
    addButton.current?.focus();
  };

  return (
    <div className="grid gap-5">
      {heading && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {heading}
          {tools && <div className="flex flex-wrap gap-2">{tools(list.addAll)}</div>}
        </div>
      )}
      <FormCard>
        <ol className="grid gap-3">
          {list.activities.map((activity, index) => (
            <ActivityEditor
              key={activity.key}
              index={index}
              total={list.activities.length}
              withWork={withWork}
              open={list.isOpen(index)}
              onToggle={() => list.toggle(index)}
              onMove={(to) => list.move(index, to)}
              onRemove={() => remove(index)}
            />
          ))}
        </ol>
        <Button
          ref={addButton}
          type="button"
          variant="secondary"
          disabled={list.isFull}
          onClick={list.addBlank}
          className="justify-self-start"
        >
          <Plus aria-hidden />
          {t("reports.activity.add")}
        </Button>
        {list.isFull && (
          <p className="text-xs text-ink-muted">
            {t("reports.activity.full", { max: REPORT_ACTIVITY_LIMIT })}
          </p>
        )}
      </FormCard>
    </div>
  );
}
