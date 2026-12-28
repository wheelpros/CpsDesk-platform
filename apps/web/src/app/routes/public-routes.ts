import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AcceptInvitationPage } from "@/features/auth/invitation/accept-invitation-page";
import { ConfirmEmailPage } from "@/features/auth/email-change/confirm-email-page";
import { ForgotPasswordPage } from "@/features/auth/password/forgot-password-page";
import { ResetPasswordPage } from "@/features/auth/password/reset-password-page";
import { SignInPage } from "@/features/auth/sign-in/sign-in-page";
import { GoogleSignUpPage } from "@/features/auth/sign-up/google-sign-up-page";
import { SignUpPage } from "@/features/auth/sign-up/sign-up-page";
import { TwoStepPage } from "@/features/auth/two-step/two-step-page";
import { BookPage } from "@/features/meetings/book/book-page";
import { accountPage, signUpPage } from "./account-page";
import { rootRoute } from "./root-route";

export const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-in",
  validateSearch: z.object({
    redirect: z.string().optional(),
    error: z.string().optional(),
    notice: z.enum(["password-reset"]).optional().catch(undefined),
  }),
  component: SignInPage,
});

export const twoStepRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/two-step",
  validateSearch: z.object({ redirect: z.string().optional() }),
  ...accountPage,
  component: TwoStepPage,
});

export const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-up",
  ...signUpPage,
  component: SignUpPage,
});

/** Where Google brings back someone who has no account here yet. */
export const googleSignUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-up/google",
  ...signUpPage,
  component: GoogleSignUpPage,
});

export const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  ...accountPage,
  component: ForgotPasswordPage,
});

export const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  ...accountPage,
  component: ResetPasswordPage,
});

export const acceptInvitationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/accept-invitation",
  validateSearch: z.object({ error: z.string().optional() }),
  ...accountPage,
  component: AcceptInvitationPage,
});

/** From the email a Director's correction sends to a colleague's new address. */
export const confirmEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/confirm-email",
  ...accountPage,
  component: ConfirmEmailPage,
});

/** The emailed booking link: no sign-in, the token in the address's fragment. */
export const bookRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/book",
  component: BookPage,
});
