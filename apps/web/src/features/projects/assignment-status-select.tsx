import { ASSIGNMENT_STATUSES, type AssignmentStatus } from "@cpsdesk/contracts";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

interface AssignmentStatusSelectProps {
  value: AssignmentStatus;
  onChange: (status: AssignmentStatus) => void;
  /** Says whose status it is, since the select shows only the status. */
  label: string;
  /** Full width on a phone card; a fixed width in a row. */
  wide?: boolean;
  disabled?: boolean;
  triggerRef?: Ref<HTMLButtonElement>;
}

/** New, in progress or done: someone's part of a phase. */
export function AssignmentStatusSelect(props: AssignmentStatusSelectProps) {
  const { value, onChange, label, wide, disabled, triggerRef } = props;
  const { t } = useTranslation();
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as AssignmentStatus)}
      disabled={disabled}
    >
      <SelectTrigger
        ref={triggerRef}
        className={wide ? "h-11 w-full text-[13px]" : "h-8 w-36 text-[13px]"}
        aria-label={label}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ASSIGNMENT_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {t(`projects.assignment.${status}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
