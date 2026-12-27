import { Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { usePageTitle } from "@/shared/hooks/use-page-title";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { useSessionRefresh } from "../shell-queries";
import { SkipLink } from "../skip-link";
import { firstDeskPage, openDeskPage } from "./sales-navigation";
import { SalesNavbar } from "./sales-navbar";

/** The signed-in sales desk: a navbar over the page, and none of the portal's menu. */
export function SalesShell() {
  const { t } = useTranslation();
  const main = useRef<HTMLElement>(null);
  const user = useSignedInUser();
  const { pathname } = useLocation();
  const page = openDeskPage(user, pathname);
  usePageTitle(t(page?.label ?? "nav.main"));
  useSessionRefresh();
  // Permissions change while a page is open (the session refreshes): leave a page that closed.
  if (!page) return <Navigate to={firstDeskPage(user)} replace />;
  return (
    <TooltipProvider>
      <SkipLink main={main} />
      <SalesNavbar />
      <main
        ref={main}
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-[min(100%-2rem,75rem)] pt-7 pb-10 focus-visible:outline-offset-4 tablet:pt-10"
      >
        <Outlet />
      </main>
    </TooltipProvider>
  );
}
