import { EllipsisVertical } from "lucide-react";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { ActionMenu } from "./action-menu";
import type { PopupAction } from "./popup-action";

interface RowMenuProps {
  /** Names the row, such as "Actions for Opening hours". */
  label: string;
  /** What the row is called, over the actions on a phone. */
  title: string;
  actions: readonly PopupAction[];
}

/** The three dots at the end of a list's row. */
export function RowMenu({ label, title, actions }: RowMenuProps) {
  const isPhone = useIsPhone();
  return (
    <ActionMenu
      title={title}
      actions={actions}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          className={isPhone ? "size-11" : undefined}
          aria-label={label}
        >
          <EllipsisVertical aria-hidden />
        </Button>
      }
    />
  );
}
