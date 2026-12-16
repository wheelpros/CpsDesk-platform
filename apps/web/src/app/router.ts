import { createRouter } from "@tanstack/react-router";
import { ClientsPage } from "@/features/clients/list/clients-page";
import { ConnectedAppsPage } from "@/features/connected-apps/connected-apps-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { FilesPage } from "@/features/files/files-page";
import { AppointmentsPage } from "@/features/meetings/staff/appointments-page";
import { ProfilePage } from "@/features/profile/profile-page";
import { ProjectsPage } from "@/features/projects/list/projects-page";
import { ComingSoonPage } from "./coming-soon-page";
import { rootRoute } from "./routes/root-route";
import { appRoute } from "./routes/app-route";
import {
  signInRoute,
  signUpRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  acceptInvitationRoute,
  bookRoute,
} from "./routes/public-routes";
import { signUpRequestRoute, clientProfileRoute } from "./routes/client-routes";
import {
  newProjectRoute,
  editProjectRoute,
  projectRoute,
  newPhaseRoute,
  editPhaseRoute,
  phaseRoute,
} from "./routes/project-routes";
import { contentRoute, newPostRoute, editPostRoute, postRoute } from "./routes/content-routes";
import { formsRoute, newFormRoute, editFormRoute, answerFormRoute } from "./routes/form-routes";
import {
  inquiriesRoute,
  inquiryRoute,
  newInquiryRoute,
  editInquiryRoute,
  publicInquiryRoute,
} from "./routes/inquiry-routes";
import { COMING_SOON, page } from "./routes/menu-routes";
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
import { trackingRoute } from "./routes/tracking-route";

const routeTree = rootRoute.addChildren([
  signInRoute,
  signUpRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  acceptInvitationRoute,
  bookRoute,
  publicInquiryRoute,
  appRoute.addChildren([
    page("/", DashboardPage),
    page("/clients", ClientsPage),
    signUpRequestRoute,
    clientProfileRoute,
    page("/profile", ProfilePage),
    page("/connected-apps", ConnectedAppsPage),
    page("/projects", ProjectsPage),
    page("/appointments", AppointmentsPage),
    page("/files", FilesPage),
    settingsRoute,
    settingsSectionRoute,
    formsRoute,
    messagesRoute,
    notificationsRoute,
    trackingRoute,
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
    ...COMING_SOON.map((path) => page(path, ComingSoonPage)),
  ]),
]);

export const router = createRouter({
  routeTree,
  // Set for real by <RouterProvider context>, once the query client exists.
  context: { queryClient: undefined! },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
