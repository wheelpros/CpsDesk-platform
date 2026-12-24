import { Ellipsis } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { ActionButton } from "./action-button";
import { ActionMenu } from "./action-menu";
import type { PopupAction } from "./popup-action";

interface ActionFooterProps {
  main?: PopupAction;
  /** The other answer to the same question, such as Return beside Approve. */
  second?: PopupAction;
  more?: readonly PopupAction[];
  /** What the pop-up is about. */
  title: string;
}

/** One clear button for the next step, with everything else under More. */
export function ActionFooter({ main, second, more = [], title }: ActionFooterProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  if (!main && !second && more.length === 0) return null;
  return (
    <footer className="flex items-center gap-2 border-t border-line px-4.5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] tablet:px-6">
      {more.length > 0 && (
        <ActionMenu
          title={title}
          align="start"
          actions={more}
          trigger={
            isPhone ? (
              <Button
                variant="secondary"
                size="icon"
                className="size-11.5"
                aria-label={t("shared.moreActions")}
              >
                <Ellipsis aria-hidden />
              </Button>
            ) : (
              <Button variant="ghost">
                <Ellipsis aria-hidden />
                {t("shared.more")}
              </Button>
            )
          }
        />
      )}
      <div className="ms-auto flex gap-2 max-tablet:flex-1 max-tablet:[&>*]:h-auto max-tablet:[&>*]:min-h-11.5 max-tablet:[&>*]:flex-1">
        {second && <ActionButton action={second} variant="secondary" withIcon={false} />}
        {main && <ActionButton action={main} />}
      </div>
    </footer>
  );
}
