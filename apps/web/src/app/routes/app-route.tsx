import { createRoute, redirect } from "@tanstack/react-router";
import { RequireSignIn } from "@/features/auth/require-sign-in";
import { meQuery } from "@/features/auth/use-session";
import { UploadsProvider } from "@/features/files/upload/uploads-context";
import { canOpen, firstPage } from "../shell/navigation";
import { Shell } from "../shell/shell";
import { shellCountsQuery } from "../shell/shell-queries";
import { rootRoute } from "./root-route";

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
    if (!user || canOpen(user, location.pathname)) return;
    // Some pages open while something waits there (an activity report), so ask before refusing.
    const counts = await context.queryClient.ensureQueryData(shellCountsQuery).catch(() => ({}));
    if (!canOpen(user, location.pathname, counts)) {
      throw redirect({ to: firstPage(user, counts), replace: true });
    }
  },
  component: () => (
    <RequireSignIn>
      <UploadsProvider>
        <Shell />
      </UploadsProvider>
    </RequireSignIn>
  ),
});
