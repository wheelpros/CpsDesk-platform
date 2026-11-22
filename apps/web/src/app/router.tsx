import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { ClientsPage } from "@/features/clients/clients-page";
import { OverviewPage } from "@/features/overview/overview-page";
import { Shell } from "./shell";

const rootRoute = createRootRoute({ component: Shell });

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: OverviewPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/clients", component: ClientsPage }),
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
