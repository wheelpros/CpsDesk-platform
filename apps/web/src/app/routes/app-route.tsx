import { createRoute, redirect } from "@tanstack/react-router";
import type { CurrentUser } from "@cpsdesk/contracts";
import { RequireSignIn } from "@/features/auth/require-sign-in";
import { meQuery } from "@/features/auth/use-session";
import { UploadsProvider } from "@/features/files/upload/uploads-context";
import { useAgency } from "@/shared/agency/agency-context";
import { canOpen, firstPage } from "../shell/navigation";
import { firstDeskPage, openDeskPage } from "../shell/sales/sales-navigation";
import { SalesShell } from "../shell/sales/sales-shell";
import { Shell } from "../shell/shell";
import { shellCountsQuery } from "../shell/shell-queries";
import { agencyIn } from "./account-page";
import { rootRoute, type RouterContext } from "./root-route";

/**
 * Everything inside the shell needs a session. A page the person can't open
 * sends them to the first one they can; the API refuses its data either way.
 * Signed out, RequireSignIn sends them to sign in.
 */
export const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(meQuery);
    if (!user) return;
    const other = agencyIn({ context })?.salesDesk
      ? otherDeskPage(user, location.pathname)
      : await otherPortalPage(user, location.pathname, context);
    if (other) throw redirect({ to: other, replace: true });
  },
  component: () => (
    <RequireSignIn>
      <SiteShell />
    </RequireSignIn>
  ),
});

function SiteShell() {
  if (useAgency().salesDesk) return <SalesShell />;
  return (
    <UploadsProvider>
      <Shell />
    </UploadsProvider>
  );
}

/** The page to open instead, when this one is closed to the person. */
const otherDeskPage = (user: CurrentUser, pathname: string) =>
  openDeskPage(user, pathname) ? undefined : firstDeskPage(user);

async function otherPortalPage(user: CurrentUser, pathname: string, context: RouterContext) {
  if (canOpen(user, pathname)) return undefined;
  // Some pages open while something waits there (an activity report), so ask before refusing.
  const counts = await context.queryClient.ensureQueryData(shellCountsQuery).catch(() => ({}));
  return canOpen(user, pathname, counts) ? undefined : firstPage(user, counts);
}
