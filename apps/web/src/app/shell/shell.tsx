import { Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { DemoSwitcher } from "@/features/demo/demo-switcher";
import { useMessagesStream } from "@/features/messages/live/use-messages-stream";
import { useNotificationsStream } from "@/features/notifications/live/use-notifications-stream";
import { RecordingNotice } from "@/features/session-recording/recording-notice";
import { useSessionRecording } from "@/features/session-recording/use-session-recording";
import { sectionTitleKey } from "@/features/settings/hub/settings-sections";
import { useDetectTimeZone } from "@/features/settings/general/time-zone/use-detect-time-zone";
import { useAgency } from "@/shared/agency/agency-context";
import { usePageTitle } from "@/shared/hooks/use-page-title";
import { SidebarProvider } from "@/shared/ui/sidebar";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { AppSidebar } from "./app-sidebar";
import { canOpen, firstPage, pageAt } from "./navigation";
import { useSessionRefresh, useShellCounts } from "./shell-queries";
import { PhoneTopBar } from "./phone-top-bar";

/**
 * The signed-in app: the sidebar on the reading side (right in Arabic) and the
 * page beside it. There is no desktop top bar; each page carries its own title.
 */
export function Shell() {
  const { t } = useTranslation();
  const main = useRef<HTMLElement>(null);
  const user = useSignedInUser();
  const { demo } = useAgency();
  const { pathname } = useLocation();
  const counts = useShellCounts();
  usePageTitle(t(sectionTitleKey(pathname) ?? pageAt(user, pathname)?.label ?? "nav.main"));
  useSessionRefresh();
  useDetectTimeZone();
  useSessionRecording();
  useMessagesStream(canOpen(user, "/messages", counts));
  useNotificationsStream(canOpen(user, "/notifications", counts));
  // Permissions change while a page is open (the session refreshes): leave a page that closed.
  if (!canOpen(user, pathname, counts)) return <Navigate to={firstPage(user, counts)} replace />;
  return (
    <SidebarProvider storageKey={`cpsdesk.sidebar-collapsed.${user.id}`}>
      <TooltipProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-brand focus:px-4 focus:py-3 focus:font-bold focus:text-brand-ink"
          onClick={(event) => {
            event.preventDefault();
            main.current?.focus();
            main.current?.scrollIntoView({ block: "start" });
          }}
        >
          {t("shell.skipToContent")}
        </a>
        <RecordingNotice />
        <div className="flex min-h-dvh">
          <AppSidebar />
          <div className="min-w-0 flex-1">
            <PhoneTopBar />
            <main
              ref={main}
              id="main-content"
              tabIndex={-1}
              className="scroll-mt-14.5 px-4 py-5 focus-visible:-outline-offset-2 tablet:px-4.5 tablet:py-6 wide:p-8.75"
            >
              {demo && <DemoSwitcher />}
              <Outlet />
            </main>
          </div>
        </div>
      </TooltipProvider>
    </SidebarProvider>
  );
}
