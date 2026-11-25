import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { z } from "zod";
import { RequireSignIn } from "@/features/auth/require-sign-in";
import { AcceptInvitationPage } from "@/features/auth/accept-invitation-page";
import { ForgotPasswordPage } from "@/features/auth/forgot-password-page";
import { ResetPasswordPage } from "@/features/auth/reset-password-page";
import { SignInPage } from "@/features/auth/sign-in-page";
import { SignUpPage } from "@/features/auth/sign-up-page";
import { ClientsPage } from "@/features/clients/list/clients-page";
import { ClientProfilePage } from "@/features/clients/profile/client-profile-page";
import { SignUpRequestPage } from "@/features/clients/sign-up/sign-up-request-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { meQuery } from "@/features/auth/use-session";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { FilesPage } from "@/features/files/files-page";
import { UploadsProvider } from "@/features/files/upload/uploads-context";
import { AnswerFormPage } from "@/features/forms/answer/answer-page";
import { EditFormPage, NewFormPage } from "@/features/forms/builder/form-builder-page";
import { FormsPage } from "@/features/forms/forms-page";
import { AppointmentsPage } from "@/features/meetings/staff/appointments-page";
import { BookPage } from "@/features/meetings/book/book-page";
import { ProfilePage } from "@/features/profile/profile-page";
import { EditProjectPage, NewProjectPage } from "@/features/projects/form/project-form-page";
import { ProjectPage } from "@/features/projects/detail/project-page";
import { ProjectsPage } from "@/features/projects/list/projects-page";
import { PhasePage } from "@/features/projects/phase/phase-page";
import { EditPhasePage, NewPhasePage } from "@/features/projects/phase-form/phase-form-page";
import { ComingSoonPage } from "./coming-soon-page";
import { canOpen, firstPage, type MenuPath } from "./navigation";
import { Shell } from "./shell";
import { shellCountsQuery } from "./shell-queries";

interface RouterContext {
  queryClient: QueryClient;
}

const rootRoute = createRootRouteWithContext<RouterContext>()({ component: Outlet });

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-in",
  validateSearch: z.object({
    redirect: z.string().optional(),
    error: z.string().optional(),
    notice: z.enum(["password-reset"]).optional().catch(undefined),
  }),
  component: SignInPage,
});

const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-up",
  component: SignUpPage,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  component: ForgotPasswordPage,
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  component: ResetPasswordPage,
});

/**
 * Everything inside the shell needs a session. A page the person can't open
 * sends them to the first one they can; the API refuses its data either way.
 * Signed out, RequireSignIn sends them to sign in.
 */
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(meQuery);
    if (!user || canOpen(user, location.pathname)) return;
    // Some pages open while something waits there (an activity report), so ask before refusing.
    const counts = await context.queryClient.ensureQueryData(shellCountsQuery).catch(() => ({}));
    if (!canOpen(user, location.pathname, counts)) {
      throw redirect({ to: firstPage(user, counts), replace: true });
    }
  },
  component: () => (
    <RequireSignIn>
      <UploadsProvider>
        <Shell />
      </UploadsProvider>
    </RequireSignIn>
  ),
});

/** Menu pages not rebuilt yet, staff and client alike. */
const COMING_SOON = [
  "/content",
  "/inquiries",
  "/messages",
  "/notifications",
  "/tracking",
  "/activity-reports",
  "/help",
] as const satisfies readonly MenuPath[];

function page<P extends MenuPath>(path: P, component: () => React.ReactNode) {
  return createRoute({ getParentRoute: () => appRoute, path, component });
}

/** Pages under a menu page: the menu item stays highlighted, and opening them needs the same permission. */
const signUpRequestRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/clients/sign-ups/$id",
  component: SignUpRequestPage,
});

const clientProfileRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/clients/$id",
  component: ClientProfilePage,
});

/* Projects: staff and clients share these addresses; each page draws the viewer's own. */
const newProjectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/new",
  component: NewProjectPage,
});

const editProjectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/edit",
  component: EditProjectPage,
});

const projectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id",
  component: ProjectPage,
});

const newPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/new",
  component: NewPhasePage,
});

const editPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId/edit",
  component: EditPhasePage,
});

const phaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId",
  component: PhasePage,
});

/* Forms: staff and clients share the list; `open` is the form an email links staff to. */
const formsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms",
  validateSearch: z.object({ open: z.uuid().optional().catch(undefined) }),
  component: FormsPage,
});

/** `from` is the form whose questions are sent again. */
const newFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/new",
  validateSearch: z.object({ from: z.uuid().optional().catch(undefined) }),
  component: NewFormPage,
});

const editFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/$id/edit",
  component: EditFormPage,
});

const answerFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/$id/answer",
  component: AnswerFormPage,
});

const acceptInvitationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/accept-invitation",
  component: AcceptInvitationPage,
});

/** The emailed booking link: no sign-in, the token in the address's fragment. */
const bookRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/book",
  component: BookPage,
});

const routeTree = rootRoute.addChildren([
  signInRoute,
  signUpRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  acceptInvitationRoute,
  bookRoute,
  appRoute.addChildren([
    page("/", DashboardPage),
    page("/clients", ClientsPage),
    signUpRequestRoute,
    clientProfileRoute,
    page("/profile", ProfilePage),
    page("/projects", ProjectsPage),
    page("/appointments", AppointmentsPage),
    page("/files", FilesPage),
    page("/settings", SettingsPage),
    formsRoute,
    newFormRoute,
    editFormRoute,
    answerFormRoute,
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
