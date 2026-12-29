import { createRoute } from "@tanstack/react-router";
import { requestsSearchSchema } from "@/features/sales/requests/requests-search";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

export const demoRequestsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/demo-requests",
  validateSearch: requestsSearchSchema,
  component: lazyPage(() => import("@/features/sales/requests/requests-page"), "RequestsPage"),
});

export const demoLinksRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/demo-links",
  component: lazyPage(() => import("@/features/sales/demos/demos-page"), "DemosPage"),
});
