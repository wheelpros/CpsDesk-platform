import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import { DropdownMenu, DropdownMenuTrigger } from "@/shared/ui/dropdown-menu";
import { useSidebar } from "@/shared/ui/sidebar";
import { initialOf } from "./account-menu";
import { useShellCounts } from "./shell-queries";
import { AccountMenuContent } from "./account-menu-content";

/**
 * On phones the sidebar is a drawer: this bar opens it at the start, and
 * carries the account at the end. The page's own heading names the page. A
 * dot on the menu button says notifications are waiting inside.
 */
export function PhoneTopBar() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const { mode, isDrawerOpen, setDrawerOpen, drawerTriggerRef } = useSidebar();
  const unread = useShellCounts().notifications ?? 0;
  if (mode !== "drawer") return null;

  return (
    <header className="sticky top-0 z-30 flex h-14.5 items-center justify-between gap-2 border-b border-line bg-surface px-2.5">
      <Button
        ref={drawerTriggerRef}
        variant="ghost"
        size="icon"
        className="relative text-ink hover:bg-nav-hover"
        aria-label={unread ? t("shell.openMenuUnread", { count: unread }) : t("shell.openMenu")}
        aria-haspopup="dialog"
        aria-expanded={isDrawerOpen}
        onClick={() => setDrawerOpen(true)}
      >
        <Menu className="size-6!" aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute end-1.5 top-2 size-2.25 rounded-full bg-badge ring-2 ring-surface"
          />
        )}
      </Button>
      {/* Not modal, like the sidebar's account menu: the page stays readable. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={user.name}
          className="grid size-10 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
        >
          <span
            aria-hidden
            className="grid size-9 place-items-center rounded-full bg-brand-soft text-[13px] font-extrabold text-ink"
          >
            {initialOf(user.name)}
          </span>
        </DropdownMenuTrigger>
        <AccountMenuContent side="bottom" align="end" className="min-w-62" />
      </DropdownMenu>
    </header>
  );
}
