import { Outlet } from "@tanstack/react-router";
import { useSignedInUser } from "@/features/auth/use-session";
import { SidebarProvider } from "@/shared/ui/sidebar";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { AppSidebar } from "./app-sidebar";
import { PhoneTopBar } from "./phone-top-bar";

/**
 * The signed-in app: the sidebar on the reading side (right in Arabic) and the
 * page beside it. There is no desktop top bar; each page carries its own title.
 */
export function Shell() {
  const user = useSignedInUser();
  return (
    <SidebarProvider storageKey={`cpsdesk.sidebar-collapsed.${user.id}`}>
      <TooltipProvider>
        <div className="flex min-h-dvh">
          <AppSidebar />
          <div className="min-w-0 flex-1">
            <PhoneTopBar />
            <main className="px-4 py-5 tablet:px-4.5 tablet:py-6 wide:p-8.75">
              <Outlet />
            </main>
          </div>
        </div>
      </TooltipProvider>
    </SidebarProvider>
  );
}
