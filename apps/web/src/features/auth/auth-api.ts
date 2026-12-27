import {
  currentUserSchema,
  emailChangeSchema,
  googleNewcomerSchema,
  googleStartSchema,
  invitationSchema,
  signInReplySchema,
  type AcceptInvitation,
  type ChangePassword,
  type CompletePasswordReset,
  type CurrentUser,
  type EmailChange,
  type GoogleNewcomer,
  type GoogleSignUp,
  type GoogleStart,
  type Invitation,
  type RequestPasswordReset,
  type SignIn,
  type SignInReply,
  type SignUp,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const nothing = z.null();

/** Signing in and out, password resets, invitations and Register. */
export const authApi = {
  me: (): Promise<CurrentUser> => request(currentUserSchema, "/auth/me"),
  signIn: (input: SignIn): Promise<SignInReply> =>
    request(signInReplySchema, "/auth/sign-in", send("POST", input)),
  signOut: (): Promise<null> => request(nothing, "/auth/sign-out", send("POST")),
  /** Ends every other session; this one stays signed in. */
  changePassword: (input: ChangePassword): Promise<null> =>
    request(nothing, "/auth/password", send("POST", input)),
  requestPasswordReset: (input: RequestPasswordReset): Promise<null> =>
    request(nothing, "/auth/password-reset", send("POST", input)),
  checkPasswordReset: (token: string): Promise<null> =>
    request(nothing, "/auth/password-reset/check", send("POST", { token })),
  completePasswordReset: (input: CompletePasswordReset): Promise<null> =>
    request(nothing, "/auth/password-reset/complete", send("POST", input)),
  checkInvitation: (token: string): Promise<Invitation> =>
    request(invitationSchema, "/invitations/check", send("POST", { token })),
  acceptInvitation: (input: AcceptInvitation): Promise<SignInReply> =>
    request(signInReplySchema, "/invitations/accept", send("POST", input)),
  startInvitedGoogle: (token: string): Promise<GoogleStart> =>
    request(googleStartSchema, "/auth/google/start-invited", send("POST", { token })),
  checkEmailChange: (token: string): Promise<EmailChange> =>
    request(emailChangeSchema, "/auth/email-change/check", send("POST", { token })),
  confirmEmailChange: (token: string): Promise<null> =>
    request(nothing, "/auth/email-change/confirm", send("POST", { token })),
  signUp: (input: SignUp): Promise<null> => request(nothing, "/sign-up", send("POST", input)),
  googleNewcomer: (): Promise<GoogleNewcomer> => request(googleNewcomerSchema, "/sign-up/google"),
  googleSignUp: (input: GoogleSignUp): Promise<null> =>
    request(nothing, "/sign-up/google", send("POST", input)),
};
