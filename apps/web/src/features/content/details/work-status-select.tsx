import { CONTENT_WORK_STATUSES, type ContentWorkStatus } from "@cpsdesk/contracts";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

interface WorkStatusSelectProps {
  value: ContentWorkStatus;
  onChange: (status: ContentWorkStatus) => void;
  /** Says whose progress it is, since the select shows only the status. */
  label: string;
  /** Full width on a phone card; a fixed width in a row. */
  wide?: boolean;
  disabled?: boolean;
  triggerRef?: Ref<HTMLButtonElement>;
  options?: readonly ContentWorkStatus[];
}

/** To do, in progress or done: someone's progress on a post. */
export function WorkStatusSelect({
  value,
  onChange,
  label,
  wide,
  disabled,
  triggerRef,
  options = CONTENT_WORK_STATUSES,
}: WorkStatusSelectProps) {
  const { t } = useTranslation();
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as ContentWorkStatus)}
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
        {options.map((status) => (
          <SelectItem key={status} value={status}>
            {t(`content.work.${status}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
