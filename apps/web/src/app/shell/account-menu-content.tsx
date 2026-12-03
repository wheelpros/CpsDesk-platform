import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser, useSignOut } from "@/features/auth/use-session";
import { MenuPreferences } from "@/shared/preferences/preferences";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";
import { useSidebar } from "@/shared/ui/sidebar";
import { CLIENT_PROFILE } from "./navigation";

type AccountMenuContentProps = Pick<
  ComponentProps<typeof DropdownMenuContent>,
  "side" | "align" | "className"
>;

/** What the account opens, wherever it sits: preferences, Profile (clients) and Sign out. */
export function AccountMenuContent(props: AccountMenuContentProps) {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const { setDrawerOpen } = useSidebar();
  const signOut = useSignOut();
  const navigate = useNavigate();
  return (
    <DropdownMenuContent {...props}>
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
  );
}
