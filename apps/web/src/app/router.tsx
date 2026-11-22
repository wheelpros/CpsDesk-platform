import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { z } from "zod";
import { RequireSignIn } from "@/features/auth/require-sign-in";
import { SignInPage } from "@/features/auth/sign-in-page";
import { ClientsPage } from "@/features/clients/clients-page";
import { OverviewPage } from "@/features/overview/overview-page";
import { Shell } from "./shell";

const rootRoute = createRootRoute({ component: Outlet });

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-in",
  validateSearch: z.object({
    redirect: z.string().optional(),
    error: z.string().optional(),
  }),
  component: SignInPage,
});

/** Everything inside the shell needs a session. */
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  component: () => (
    <RequireSignIn>
      <Shell />
    </RequireSignIn>
  ),
});

const routeTree = rootRoute.addChildren([
  signInRoute,
  appRoute.addChildren([
    createRoute({ getParentRoute: () => appRoute, path: "/", component: OverviewPage }),
    createRoute({ getParentRoute: () => appRoute, path: "/clients", component: ClientsPage }),
  ]),
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
