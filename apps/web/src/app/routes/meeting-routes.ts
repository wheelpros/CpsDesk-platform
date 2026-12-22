import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { AppointmentsPage } from "@/features/meetings/staff/appointments-page";
import { appRoute } from "./app-route";

/** `meeting` is the one a notice or an email links to: clients read theirs on the dashboard. */
const linkedMeetingSearch = z.object({ meeting: z.uuid().optional().catch(undefined) });

export const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  validateSearch: linkedMeetingSearch,
  component: DashboardPage,
});

export const appointmentsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/appointments",
  validateSearch: linkedMeetingSearch,
  component: AppointmentsPage,
});
