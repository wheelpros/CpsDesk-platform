import { useDirection } from "@radix-ui/react-direction";
import type { CurrentUser } from "@cpsdesk/contracts";
import { EllipsisVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useSampleRole } from "@/features/demo/accounts/use-sample-role";
import { DropdownMenu, DropdownMenuTrigger } from "@/shared/ui/dropdown-menu";
import { cn } from "@/shared/lib/cn";
import { useSidebar } from "@/shared/ui/sidebar";
import { AccountMenuContent } from "./account-menu-content";

import { useQuery } from "@tanstack/react-query";
import { myProfileQuery } from "@/features/profile/profile-api";
import { Avatar, AvatarImage, AvatarFallback, initialOf } from "@/shared/ui/avatar";
export function AccountAvatar({ name }: { name: string }) {
  const { data } = useQuery(myProfileQuery);
  return (
    <Avatar aria-hidden>
      {data?.photoUrl && <AvatarImage src={data.photoUrl} alt="" />}
      <AvatarFallback className="bg-brand-soft text-ink">{initialOf(name)}</AvatarFallback>
    </Avatar>
  );
}

/** Under the name: the staff member's role, or for a client, that they are one. */
function useSubtitle(user: CurrentUser): string {
  const { t } = useTranslation();
  if (user.kind === "client") return t("shell.client");
  return user.role ? t(`roles.${user.role}`, { defaultValue: "" }) : "";
}

/**
 * The account card at the foot of the sidebar, opening Profile and
 * Sign out. On phones the top bar carries the account instead.
 */
export function AccountMenu() {
  const user = useSignedInUser();
  const role = useSubtitle(user);
  const sampleRole = useSampleRole();
  const name = sampleRole ?? user.name;
  const subtitle = sampleRole ? "" : role;
  const { mode } = useSidebar();
  const direction = useDirection();
  const isRail = mode === "rail";
  if (mode === "drawer") return null;

  return (
    // Not modal: a menu leaves the page readable, so nothing focusable sits under aria-hidden.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        title={isRail ? name : undefined}
        className="flex w-full items-center gap-2.5 rounded-control border border-line bg-surface p-2.25 text-start text-ink hover:bg-nav-hover group-data-[mode=rail]/sidebar:justify-center group-data-[mode=rail]/sidebar:p-1.75"
      >
        <AccountAvatar name={name} />
        <span className="min-w-0 flex-1 group-data-[mode=rail]/sidebar:sr-only">
          <span className="block truncate text-[13px] font-bold">
            <bdi>{name}</bdi>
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
      <AccountMenuContent
        side={isRail ? (direction === "rtl" ? "left" : "right") : "top"}
        align={isRail ? "end" : "start"}
        className={cn("min-w-62", !isRail && "w-(--radix-dropdown-menu-trigger-width)")}
      />
    </DropdownMenu>
  );
}
