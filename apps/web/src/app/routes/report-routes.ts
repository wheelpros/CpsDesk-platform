import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { REPORT_PAGE_TABS } from "@/features/reports/details/report-page-tabs";
import { ReportPage } from "@/features/reports/details/report-page";
import { REPORT_FORM_STEPS } from "@/features/reports/form/common/report-steps";
import { EditReportPage } from "@/features/reports/form/pages/edit-report-page";
import { CreateReportPage } from "@/features/reports/form/pages/create-report-page";
import { RequestReportPage } from "@/features/reports/form/pages/request-report-page";
import { ReportsPage } from "@/features/reports/list/reports-page";
import { reportsSearchSchema } from "@/features/reports/list/reports-search";
import { NewTemplatePage } from "@/features/reports/templates/form/new-template-page";
import { EditTemplatePage } from "@/features/reports/templates/form/edit-template-page";
import { appRoute } from "./app-route";

export const reportsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports",
  validateSearch: reportsSearchSchema,
  component: ReportsPage,
});

/** `step` keeps a form's step across a reload. */
const stepSearch = z.object({ step: z.enum(REPORT_FORM_STEPS).optional().catch(undefined) });

export const createReportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/new",
  validateSearch: stepSearch,
  component: CreateReportPage,
});

export const requestReportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/request",
  validateSearch: stepSearch,
  component: RequestReportPage,
});

export const reportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/$id",
  validateSearch: z.object({ tab: z.enum(REPORT_PAGE_TABS).optional().catch(undefined) }),
  component: ReportPage,
});

export const editReportRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/$id/edit",
  validateSearch: stepSearch,
  component: EditReportPage,
});

export const newTemplateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/templates/new",
  component: NewTemplatePage,
});

export const editTemplateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/activity-reports/templates/$id/edit",
  component: EditTemplatePage,
});
