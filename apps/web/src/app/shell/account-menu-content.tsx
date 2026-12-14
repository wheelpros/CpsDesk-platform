import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser, useSignOut } from "@/features/auth/use-session";
import { useConnectedApps } from "@/features/connected-apps/use-connected-apps";
import { MenuPreferences } from "@/shared/preferences/preferences";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { useSidebar } from "@/shared/ui/sidebar";
import { CLIENT_PROFILE, STAFF_APPS, type MenuItem } from "./navigation";

type AccountMenuContentProps = Pick<
  ComponentProps<typeof DropdownMenuContent>,
  "side" | "align" | "className"
>;

/** What the account opens: preferences, Profile or Connected apps, and Sign out. */
export function AccountMenuContent(props: AccountMenuContentProps) {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const apps = useConnectedApps();
  const signOut = useSignOut();
  const navigate = useNavigate();
  return (
    <DropdownMenuContent {...props}>
      <MenuPreferences />
      <DropdownMenuSeparator />
      {user.kind === "client" && <PageItem page={CLIENT_PROFILE} />}
      {apps.open && <PageItem page={STAFF_APPS} />}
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

function PageItem({ page }: { page: MenuItem }) {
  const { t } = useTranslation();
  const { setDrawerOpen } = useSidebar();
  return (
    <>
      <DropdownMenuItem asChild>
        <Link to={page.to} onClick={() => setDrawerOpen(false)}>
          <page.icon aria-hidden />
          {t(page.label)}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
    </>
  );
}
