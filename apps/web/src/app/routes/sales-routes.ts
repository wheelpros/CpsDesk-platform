import { createRoute } from "@tanstack/react-router";
import { DemosPage } from "@/features/sales/demos/demos-page";
import { RequestsPage } from "@/features/sales/requests/requests-page";
import { requestsSearchSchema } from "@/features/sales/requests/requests-search";
import { appRoute } from "./app-route";

export const demoRequestsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/demo-requests",
  validateSearch: requestsSearchSchema,
  component: RequestsPage,
});

export const demoLinksRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/demo-links",
  component: DemosPage,
});
