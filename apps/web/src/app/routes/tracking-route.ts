import { createRoute } from "@tanstack/react-router";
import { trackingSearchSchema } from "@/features/tracking/filters/tracking-search";
import { TrackingPage } from "@/features/tracking/page/tracking-page";
import { appRoute } from "./app-route";

export const trackingRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/tracking",
  validateSearch: trackingSearchSchema,
  component: TrackingPage,
});
