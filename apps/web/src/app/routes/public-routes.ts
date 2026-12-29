import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { accountPage, signUpPage } from "./account-page";
import { lazyPage } from "./lazy-page";
import { rootRoute } from "./root-route";

export const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-in",
  validateSearch: z.object({
    redirect: z.string().optional(),
    error: z.string().optional(),
    notice: z.enum(["password-reset"]).optional().catch(undefined),
  }),
  component: lazyPage(() => import("@/features/auth/sign-in/sign-in-page"), "SignInPage"),
});

export const twoStepRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/two-step",
  validateSearch: z.object({ redirect: z.string().optional() }),
  ...accountPage,
  component: lazyPage(() => import("@/features/auth/two-step/two-step-page"), "TwoStepPage"),
});

export const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-up",
  ...signUpPage,
  component: lazyPage(() => import("@/features/auth/sign-up/sign-up-page"), "SignUpPage"),
});

/** Where Google brings back someone who has no account here yet. */
export const googleSignUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-up/google",
  ...signUpPage,
  component: lazyPage(
    () => import("@/features/auth/sign-up/google-sign-up-page"),
    "GoogleSignUpPage",
  ),
});

export const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  ...accountPage,
  component: lazyPage(
    () => import("@/features/auth/password/forgot-password-page"),
    "ForgotPasswordPage",
  ),
});

export const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  ...accountPage,
  component: lazyPage(
    () => import("@/features/auth/password/reset-password-page"),
    "ResetPasswordPage",
  ),
});

export const acceptInvitationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/accept-invitation",
  validateSearch: z.object({ error: z.string().optional() }),
  ...accountPage,
  component: lazyPage(
    () => import("@/features/auth/invitation/accept-invitation-page"),
    "AcceptInvitationPage",
  ),
});

/** From the email a Director's correction sends to a colleague's new address. */
export const confirmEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/confirm-email",
  ...accountPage,
  component: lazyPage(
    () => import("@/features/auth/email-change/confirm-email-page"),
    "ConfirmEmailPage",
  ),
});

/** The emailed booking link: no sign-in, the token in the address's fragment. */
export const bookRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/book",
  component: lazyPage(() => import("@/features/meetings/book/book-page"), "BookPage"),
});
