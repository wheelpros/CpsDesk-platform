import { Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { useSignedInUser } from "@/features/auth/use-session";
import { DemoSwitcher } from "@/features/demo/demo-switcher";
import { useMessagesStream } from "@/features/messages/live/use-messages-stream";
import { useNotificationsStream } from "@/features/notifications/live/use-notifications-stream";
import { useDetectTimeZone } from "@/features/settings/general/time-zone/use-detect-time-zone";
import { useAgency } from "@/shared/agency/agency-context";
import { SidebarProvider } from "@/shared/ui/sidebar";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { AppSidebar } from "./app-sidebar";
import { canOpen, firstPage } from "./navigation";
import { useSessionRefresh, useShellCounts } from "./shell-queries";
import { PhoneTopBar } from "./phone-top-bar";

/**
 * The signed-in app: the sidebar on the reading side (right in Arabic) and the
 * page beside it. There is no desktop top bar; each page carries its own title.
 */
export function Shell() {
  const user = useSignedInUser();
  const { demo } = useAgency();
  const { pathname } = useLocation();
  const counts = useShellCounts();
  useSessionRefresh();
  useDetectTimeZone();
  useMessagesStream(canOpen(user, "/messages", counts));
  useNotificationsStream(canOpen(user, "/notifications", counts));
  // Permissions change while a page is open (the session refreshes): leave a page that closed.
  if (!canOpen(user, pathname, counts)) return <Navigate to={firstPage(user, counts)} replace />;
  return (
    <SidebarProvider storageKey={`cpsdesk.sidebar-collapsed.${user.id}`}>
      <TooltipProvider>
        <div className="flex min-h-dvh">
          <AppSidebar />
          <div className="min-w-0 flex-1">
            <PhoneTopBar />
            <main className="px-4 py-5 tablet:px-4.5 tablet:py-6 wide:p-8.75">
              {demo && <DemoSwitcher />}
              <Outlet />
            </main>
          </div>
        </div>
      </TooltipProvider>
    </SidebarProvider>
  );
}
