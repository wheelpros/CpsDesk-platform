import { createRoute } from "@tanstack/react-router";
import { trackingSearchSchema } from "@/features/tracking/filters/tracking-search";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

export const trackingRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/tracking",
  validateSearch: trackingSearchSchema,
  component: lazyPage(() => import("@/features/tracking/page/tracking-page"), "TrackingPage"),
});
