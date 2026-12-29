import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/** `meeting` is the one a notice or an email links to: clients read theirs on the dashboard. */
const linkedMeetingSearch = z.object({ meeting: z.uuid().optional().catch(undefined) });

export const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  validateSearch: linkedMeetingSearch,
  component: lazyPage(() => import("@/features/dashboard/dashboard-page"), "DashboardPage"),
});

export const appointmentsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/appointments",
  validateSearch: linkedMeetingSearch,
  component: lazyPage(
    () => import("@/features/meetings/staff/appointments-page"),
    "AppointmentsPage",
  ),
});
