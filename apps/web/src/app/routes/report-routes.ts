import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { REPORT_PAGE_TABS } from "@/features/reports/details/report-page-tabs";
import { REPORT_FORM_STEPS } from "@/features/reports/form/common/report-steps";
import { reportsSearchSchema } from "@/features/reports/list/reports-search";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

export const reportsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports",
  validateSearch: reportsSearchSchema,
  component: lazyPage(() => import("@/features/reports/list/reports-page"), "ReportsPage"),
});

/** `step` keeps a form's step across a reload. */
const stepSearch = z.object({ step: z.enum(REPORT_FORM_STEPS).optional().catch(undefined) });

export const createReportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/new",
  validateSearch: stepSearch,
  component: lazyPage(
    () => import("@/features/reports/form/pages/create-report-page"),
    "CreateReportPage",
  ),
});

export const requestReportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/request",
  validateSearch: stepSearch,
  component: lazyPage(
    () => import("@/features/reports/form/pages/request-report-page"),
    "RequestReportPage",
  ),
});

export const reportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/$id",
  validateSearch: z.object({ tab: z.enum(REPORT_PAGE_TABS).optional().catch(undefined) }),
  component: lazyPage(() => import("@/features/reports/details/report-page"), "ReportPage"),
});

export const editReportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/$id/edit",
  validateSearch: stepSearch,
  component: lazyPage(
    () => import("@/features/reports/form/pages/edit-report-page"),
    "EditReportPage",
  ),
});

export const newTemplateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/templates/new",
  component: lazyPage(
    () => import("@/features/reports/templates/form/new-template-page"),
    "NewTemplatePage",
  ),
});

export const editTemplateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/templates/$id/edit",
  component: lazyPage(
    () => import("@/features/reports/templates/form/edit-template-page"),
    "EditTemplatePage",
  ),
});
