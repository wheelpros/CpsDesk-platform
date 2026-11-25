import { useDirection } from "@radix-ui/react-direction";
import { Link, useNavigate } from "@tanstack/react-router";
import type { CurrentUser } from "@cpsdesk/contracts";
import { EllipsisVertical, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser, useSignOut } from "@/features/auth/use-session";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/shared/lib/cn";
import { useSidebar } from "@/shared/ui/sidebar";
import { CLIENT_PROFILE } from "./navigation";
import { MenuPreferences } from "@/shared/preferences/preferences";

/** The first letter of a name, as the original portal's avatar showed it. */
export function initialOf(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "?";
}

/** Under the name: the staff member's role, or for a client, that they are one. */
function useSubtitle(user: CurrentUser): string {
  const { t } = useTranslation();
  if (user.kind === "client") return t("shell.client");
  return user.role ? t(`roles.${user.role}`, { defaultValue: "" }) : "";
}

/** The account card at the foot of the sidebar, opening Profile (clients) and Sign out. */
export function AccountMenu() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const subtitle = useSubtitle(user);
  const { mode, setDrawerOpen } = useSidebar();
  const direction = useDirection();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const isRail = mode === "rail";

  return (
    // Not modal: a menu leaves the page readable, so nothing focusable sits under aria-hidden.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        title={isRail ? user.name : undefined}
        className="flex w-full items-center gap-2.5 rounded-control border border-line bg-surface p-2.25 text-start text-ink hover:bg-nav-hover group-data-[mode=rail]/sidebar:justify-center group-data-[mode=rail]/sidebar:p-1.75"
      >
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-[13px] font-extrabold text-ink"
        >
          {initialOf(user.name)}
        </span>
        <span className="min-w-0 flex-1 group-data-[mode=rail]/sidebar:sr-only">
          <span className="block truncate text-[13px] font-bold">
            <bdi>{user.name}</bdi>
          </span>
          {subtitle && (
            <span className="block truncate text-[11px] text-ink-muted">
              <bdi>{subtitle}</bdi>
            </span>
          )}
        </span>
        <EllipsisVertical
          aria-hidden
          className="size-4 shrink-0 text-ink-faint group-data-[mode=rail]/sidebar:hidden"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={isRail ? (direction === "rtl" ? "left" : "right") : "top"}
        align={isRail ? "end" : "start"}
        className={cn("min-w-62", !isRail && "w-(--radix-dropdown-menu-trigger-width)")}
      >
        <MenuPreferences />
        <DropdownMenuSeparator />
        {user.kind === "client" && (
          <>
            <DropdownMenuItem asChild>
              <Link to={CLIENT_PROFILE.to} onClick={() => setDrawerOpen(false)}>
                <CLIENT_PROFILE.icon aria-hidden />
                {t(CLIENT_PROFILE.label)}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          variant="danger"
          onSelect={() =>
            signOut.mutate(undefined, {
              onSettled: () => void navigate({ to: "/sign-in", replace: true }),
            })
          }
        >
          <LogOut className="rtl:-scale-x-100" aria-hidden />
          {t("auth.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
