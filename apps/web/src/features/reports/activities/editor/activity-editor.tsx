import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { WorkBadge } from "../../common/badges/work-badge";
import { ActivityLine } from "../activity-line";
import type { WithActivities } from "../activity-values";
import { ActivityFields } from "./activity-fields";
import { ActivityTools } from "./activity-tools";

interface ActivityEditorProps {
  index: number;
  total: number;
  withWork: boolean;
  open: boolean;
  onToggle: () => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}

/** One activity of a form: a line while closed, its fields and tools while open. */
export function ActivityEditor(props: ActivityEditorProps) {
  const { index, total, withWork, open, onToggle, onMove, onRemove } = props;
  const { t } = useTranslation();
  const form = useFormContext<WithActivities>();
  const { title, details, outcome, status } = form.watch(`activities.${index}`);
  const failed = Boolean(form.getFieldState(`activities.${index}`, form.formState).error);
  return (
    <ActivityLine
      number={index + 1}
      title={
        open ? (
          t("reports.activity.heading", { number: index + 1 })
        ) : title.trim() ? (
          <bdi>{title}</bdi>
        ) : (
          t("reports.activity.untitled")
        )
      }
      summary={outcome || details}
      problem={failed ? t("reports.activity.missing") : undefined}
      badge={withWork && <WorkBadge status={status} />}
      done={withWork && status === "done"}
      open={open}
      onToggle={onToggle}
      tools={
        open && <ActivityTools index={index} total={total} onMove={onMove} onRemove={onRemove} />
      }
    >
      <ActivityFields index={index} withWork={withWork} />
    </ActivityLine>
  );
}
