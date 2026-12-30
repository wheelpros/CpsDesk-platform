import { createRouter } from "@tanstack/react-router";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PageError } from "./page-error";
import { rootRoute } from "./routes/root-route";
import { appRoute } from "./routes/app-route";
import {
  signInRoute,
  signUpRoute,
  googleSignUpRoute,
  twoStepRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  acceptInvitationRoute,
  confirmEmailRoute,
  bookRoute,
} from "./routes/public-routes";
import { enterDemoRoute, openDemoRoute } from "./routes/demo-routes";
import { signUpRequestRoute, clientProfileRoute } from "./routes/client-routes";
import {
  newProjectRoute,
  editProjectRoute,
  projectRoute,
  newPhaseRoute,
  editPhaseRoute,
  phaseRoute,
} from "./routes/project-routes";
import {
  contractRoute,
  documentsRoute,
  editContractRoute,
  editContractTemplateRoute,
  newContractRoute,
  newContractTemplateRoute,
  oldFilesRoute,
} from "./routes/document-routes";
import { contentRoute, newPostRoute, editPostRoute, postRoute } from "./routes/content-routes";
import { formsRoute, newFormRoute, editFormRoute, answerFormRoute } from "./routes/form-routes";
import {
  inquiriesRoute,
  inquiryRoute,
  newInquiryRoute,
  editInquiryRoute,
  publicInquiryRoute,
} from "./routes/inquiry-routes";
import { appointmentsRoute, dashboardRoute } from "./routes/meeting-routes";
import { page } from "./routes/menu-routes";
import { messagesRoute } from "./routes/messages-route";
import { notificationsRoute } from "./routes/notification-routes";
import {
  reportsRoute,
  createReportRoute,
  requestReportRoute,
  reportRoute,
  editReportRoute,
  newTemplateRoute,
  editTemplateRoute,
} from "./routes/report-routes";
import { settingsRoute, settingsSectionRoute } from "./routes/settings-routes";
import { demoLinksRoute, demoRequestsRoute } from "./routes/sales-routes";
import { trackingRoute } from "./routes/tracking-route";

const routeTree = rootRoute.addChildren([
  signInRoute,
  signUpRoute,
  googleSignUpRoute,
  twoStepRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  acceptInvitationRoute,
  confirmEmailRoute,
  bookRoute,
  publicInquiryRoute,
  openDemoRoute,
  enterDemoRoute,
  oldFilesRoute,
  appRoute.addChildren([
    dashboardRoute,
    page("/clients", () => import("@/features/clients/list/clients-page"), "ClientsPage"),
    signUpRequestRoute,
    clientProfileRoute,
    page("/profile", () => import("@/features/profile/profile-page"), "ProfilePage"),
    page(
      "/connected-apps",
      () => import("@/features/connected-apps/connected-apps-page"),
      "ConnectedAppsPage",
    ),
    page("/projects", () => import("@/features/projects/list/projects-page"), "ProjectsPage"),
    appointmentsRoute,
    documentsRoute,
    newContractRoute,
    contractRoute,
    editContractRoute,
    newContractTemplateRoute,
    editContractTemplateRoute,
    settingsRoute,
    settingsSectionRoute,
    formsRoute,
    messagesRoute,
    notificationsRoute,
    trackingRoute,
    demoRequestsRoute,
    demoLinksRoute,
    reportsRoute,
    createReportRoute,
    requestReportRoute,
    reportRoute,
    editReportRoute,
    newTemplateRoute,
    editTemplateRoute,
    newFormRoute,
    editFormRoute,
    answerFormRoute,
    inquiriesRoute,
    newInquiryRoute,
    inquiryRoute,
    editInquiryRoute,
    contentRoute,
    newPostRoute,
    postRoute,
    editPostRoute,
    newProjectRoute,
    editProjectRoute,
    projectRoute,
    newPhaseRoute,
    editPhaseRoute,
    phaseRoute,
    page("/help", () => import("@/features/help-center/help-center-page"), "HelpCenterPage"),
  ]),
]);

export const router = createRouter({
  routeTree,
  // Set for real by <RouterProvider context>, once the query client exists.
  context: { queryClient: undefined! },
  defaultErrorComponent: PageError,
  // Shown when a page takes over a second to download.
  defaultPendingComponent: LoadingRows,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
  interface HistoryState {
    /** Typed on Log In, for Forgot password. Kept out of the address, so it reaches no log. */
    email?: string;
  }
}
