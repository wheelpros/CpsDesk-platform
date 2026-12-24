import { Fragment, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { Dialog, DialogContent, DialogTitle, DialogTrigger, PHONE_SHEET } from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { PopupAction } from "./popup-action";
import { useActionAfterClose } from "./use-action-after-close";

interface ActionMenuProps {
  /** The button that opens it. It needs a name of its own. */
  trigger: ReactElement;
  actions: readonly PopupAction[];
  /** What the actions are about, read out when they open. */
  title: string;
  align?: "start" | "end";
}

/** Actions behind one button: a menu, or on a phone a sheet from the bottom of the screen. */
export function ActionMenu(props: ActionMenuProps) {
  return useIsPhone() ? <MenuSheet {...props} /> : <Menu {...props} />;
}

const startsDanger = (actions: readonly PopupAction[], index: number) =>
  index > 0 && actions[index]!.tone === "danger";

function Menu({ trigger, actions, align = "end" }: ActionMenuProps) {
  const menu = useActionAfterClose();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger ref={menu.trigger} asChild>
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className="min-w-44"
        onCloseAutoFocus={menu.onCloseAutoFocus}
      >
        {actions.map((action, index) => (
          <Fragment key={action.key}>
            {startsDanger(actions, index) && <DropdownMenuSeparator />}
            <DropdownMenuItem
              variant={action.tone}
              disabled={action.pending}
              asChild={Boolean(action.href)}
              onSelect={() => menu.choose(action)}
            >
              {action.href ? (
                <a href={action.href} download>
                  <Label action={action} />
                </a>
              ) : (
                <Label action={action} />
              )}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const SHEET_ROW =
  "flex min-h-12.5 w-full items-center gap-3 rounded-lg px-3 text-start text-base font-bold hover:bg-nav-hover disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0";

function MenuSheet({ trigger, actions, title }: ActionMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const menu = useActionAfterClose();
  const choose = (action: PopupAction) => {
    menu.choose(action);
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger ref={menu.trigger} asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent
        closeLabel={t("shared.close")}
        aria-describedby={undefined}
        onCloseAutoFocus={menu.onCloseAutoFocus}
        className={cn(PHONE_SHEET, "gap-1 px-3 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]")}
      >
        <DialogTitle className="truncate px-3 pb-2 text-sm text-ink-muted">
          <bdi>{title}</bdi>
        </DialogTitle>
        {actions.map((action, index) => (
          <Fragment key={action.key}>
            {startsDanger(actions, index) && <hr className="my-1 border-line" />}
            {action.href ? (
              <a href={action.href} download className={SHEET_ROW} onClick={() => setOpen(false)}>
                <Label action={action} />
              </a>
            ) : (
              <button
                type="button"
                disabled={action.pending}
                className={cn(SHEET_ROW, action.tone === "danger" && "text-danger")}
                onClick={() => choose(action)}
              >
                <Label action={action} />
              </button>
            )}
          </Fragment>
        ))}
      </DialogContent>
    </Dialog>
  );
}

function Label({ action: { icon: Icon, label } }: { action: PopupAction }) {
  return (
    <>
      <Icon aria-hidden />
      {label}
    </>
  );
}
