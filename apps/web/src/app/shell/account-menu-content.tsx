import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { useSignOut } from "@/features/auth/use-session";
import { useConnectedApps } from "@/features/connected-apps/use-connected-apps";
import { MenuPreferences } from "@/shared/preferences/preferences";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { ACCOUNT_PROFILE, CONNECTED_APPS, type MenuItem } from "./navigation";

interface AccountMenuContentProps extends Pick<
  ComponentProps<typeof DropdownMenuContent>,
  "side" | "align" | "className"
> {
  /** Such as closing the drawer the menu sits over. */
  onNavigate?: () => void;
}

/** What the account opens: preferences, Profile or Connected apps, and Sign out. */
export function AccountMenuContent({ onNavigate, ...props }: AccountMenuContentProps) {
  const { t } = useTranslation();
  const apps = useConnectedApps();
  const signOut = useSignOut();
  const navigate = useNavigate();
  return (
    <DropdownMenuContent {...props}>
      <MenuPreferences />
      <DropdownMenuSeparator />
      <PageItem page={ACCOUNT_PROFILE} onNavigate={onNavigate} />
      {apps.open && <PageItem page={CONNECTED_APPS} onNavigate={onNavigate} />}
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
  );
}

function PageItem({ page, onNavigate }: { page: MenuItem; onNavigate?: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <DropdownMenuItem asChild>
        <Link to={page.to} onClick={onNavigate}>
          <page.icon aria-hidden />
          {t(page.label)}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
    </>
  );
}
