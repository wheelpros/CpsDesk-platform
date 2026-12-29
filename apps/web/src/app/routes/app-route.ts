import { createRoute, redirect } from "@tanstack/react-router";
import type { CurrentUser } from "@cpsdesk/contracts";
import { meQuery } from "@/features/auth/use-session";
import { canOpen, firstPage } from "../shell/navigation";
import { firstDeskPage, openDeskPage } from "../shell/sales/sales-navigation";
import { shellCountsQuery } from "../shell/shell-queries";
import { agencyIn } from "./account-page";
import { lazyPage } from "./lazy-page";
import { rootRoute, type RouterContext } from "./root-route";

/**
 * Everything inside the shell needs a session. A page the person can't open
 * sends them to the first one they can; the API refuses its data either way.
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
  component: lazyPage(() => import("../shell/site-shell"), "SiteShell"),
});

/** The page to open instead, when this one is closed to the person. */
const otherDeskPage = (user: CurrentUser, pathname: string) =>
  openDeskPage(user, pathname) ? undefined : firstDeskPage(user);

async function otherPortalPage(user: CurrentUser, pathname: string, context: RouterContext) {
  if (canOpen(user, pathname)) return undefined;
  // Some pages open while something waits there (an activity report), so ask before refusing.
  const counts = await context.queryClient.ensureQueryData(shellCountsQuery).catch(() => ({}));
  return canOpen(user, pathname, counts) ? undefined : firstPage(user, counts);
}
