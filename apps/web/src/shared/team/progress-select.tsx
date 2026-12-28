import { ASSIGNMENT_STATUSES, type AssignmentStatus } from "@cpsdesk/contracts";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

interface ProgressSelectProps {
  value: AssignmentStatus;
  onChange: (status: AssignmentStatus) => void;
  /** Says whose progress it is, since the select shows only the status. */
  label: string;
  disabled?: boolean;
  options?: readonly AssignmentStatus[];
  /** A form's own field, full width under its label; without it, a fixed width in a row. */
  field?: { id: string; describedBy?: string; isInvalid: boolean; ref: Ref<HTMLButtonElement> };
}

/** To do, in progress or done: someone's part of a phase or post. */
export function ProgressSelect({
  value,
  onChange,
  label,
  disabled,
  options = ASSIGNMENT_STATUSES,
  field,
}: ProgressSelectProps) {
  const { t } = useTranslation();
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as AssignmentStatus)}
      disabled={disabled}
    >
      <SelectTrigger
        ref={field?.ref}
        id={field?.id}
        className={field ? "h-11 w-full" : "h-8 w-36 text-[13px]"}
        aria-label={label}
        aria-describedby={field?.describedBy}
        aria-invalid={field?.isInvalid || undefined}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((status) => (
          <SelectItem key={status} value={status}>
            {t(`workTeam.status.${status}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
