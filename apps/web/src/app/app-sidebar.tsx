import { Link, useLocation } from "@tanstack/react-router";
import { PanelLeft, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  useSidebar,
} from "@/shared/ui/sidebar";
import { AccountMenu } from "./account-menu";
import { AgencyLogo } from "./agency-logo";
import { LanguageButton } from "./language-button";
import { useAgencyName } from "./agency-context";
import { activeItem, menuFor } from "./navigation";
import { useShellCounts } from "./shell-queries";

/** The original portal's sidebar: agency logo, the person's menu, and their account at the foot. */
export function AppSidebar() {
  const { t } = useTranslation();
  return (
    <Sidebar label={t("nav.main")}>
      <SidebarContent>
        <SidebarHeader>
          <SidebarLogo />
          <div className="flex shrink-0 items-center gap-1 group-data-[mode=rail]/sidebar:flex-col group-data-[mode=rail]/sidebar:gap-2">
            <SidebarLanguageButton />
            <CollapseButton />
            <CloseDrawerButton />
          </div>
        </SidebarHeader>
        <MainMenu />
      </SidebarContent>
      <SidebarFooter>
        <AccountMenu />
      </SidebarFooter>
    </Sidebar>
  );
}

/** The logo where there is room for it; on a rail, the agency's first letter. */
function SidebarLogo() {
  const { mode } = useSidebar();
  const name = useAgencyName();
  if (mode === "rail")
    return (
      <span
        role="img"
        aria-label={name}
        className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-brand text-[15px] font-extrabold text-brand-ink"
      >
        {Array.from(name)[0]}
      </span>
    );
  return (
    <div className="min-w-0 flex-1">
      <AgencyLogo className="max-h-10 w-33 truncate text-lg" />
    </div>
  );
}

/** Phones have it in the top bar instead, where it stays visible with the drawer shut. */
function SidebarLanguageButton() {
  const { mode } = useSidebar();
  return mode === "drawer" ? null : <LanguageButton />;
}

function CollapseButton() {
  const { t } = useTranslation();
  const { canCollapse, isCollapsed, toggleCollapsed, mode } = useSidebar();
  if (!canCollapse || mode === "drawer") return null;
  const label = t(isCollapsed ? "shell.expand" : "shell.collapse");
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8.5 rounded-[9px] text-ink-muted hover:bg-nav-hover hover:text-ink"
      aria-label={label}
      title={label}
      aria-expanded={!isCollapsed}
      onClick={toggleCollapsed}
    >
      <PanelLeft className="rtl:-scale-x-100" aria-hidden />
    </Button>
  );
}

function CloseDrawerButton() {
  const { t } = useTranslation();
  const { mode, setDrawerOpen } = useSidebar();
  if (mode !== "drawer") return null;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8.5 rounded-[9px] text-ink-muted hover:bg-nav-hover hover:text-ink"
      aria-label={t("shell.closeMenu")}
      onClick={() => setDrawerOpen(false)}
    >
      <X aria-hidden />
    </Button>
  );
}

function MainMenu() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const { pathname } = useLocation();
  const { setDrawerOpen } = useSidebar();
  const counts = useShellCounts();
  const items = menuFor(user, counts);
  const active = activeItem(items, pathname);

  return (
    <nav aria-label={t("nav.main")} className="min-h-0">
      <SidebarMenu>
        {items.map((item) => {
          const label = t(item.label);
          return (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton asChild isActive={item === active} tooltip={label}>
                <Link
                  to={item.to}
                  activeOptions={{ exact: true }}
                  onClick={() => setDrawerOpen(false)}
                >
                  <item.icon aria-hidden />
                  <SidebarMenuLabel>{label}</SidebarMenuLabel>
                  <Badge count={item.badge && counts[item.badge]} />
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </nav>
  );
}

/** A count on a menu item; nothing when there is nothing waiting. */
function Badge({ count }: { count: number | undefined }) {
  if (!count) return null;
  return <SidebarMenuBadge>{count > 99 ? "99+" : count}</SidebarMenuBadge>;
}
