/* What signing in, resetting a password, accepting an invitation and registering send. */
import { z } from "zod";
import { localeSchema } from "../shared/locale";

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(200),
});
export type SignIn = z.infer<typeof signInSchema>;

/** Long enough to resist guessing; no composition rules (NIST SP 800-63B). */
export const PASSWORD_MIN_LENGTH = 12;

/** Spaces are welcome, also at the ends, and never trimmed. Nothing but spaces is too easy to guess. */
export const PASSWORD_NOT_BLANK = /\S/;

const newPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(200).regex(PASSWORD_NOT_BLANK);

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: newPasswordSchema,
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;

/** A one-time link's secret (32 random bytes, base64url), as the page read it out of the link. */
const accountTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** Ask for a reset link. The reply is the same whether or not the email has an account. */
export const requestPasswordResetSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
export type RequestPasswordReset = z.infer<typeof requestPasswordResetSchema>;

/** Is this link still good? Lets the page say so before anyone types a password. */
export const checkAccountTokenSchema = z.object({ token: accountTokenSchema });
export type CheckAccountToken = z.infer<typeof checkAccountTokenSchema>;

export const completePasswordResetSchema = z.object({
  token: accountTokenSchema,
  password: newPasswordSchema,
});
export type CompletePasswordReset = z.infer<typeof completePasswordResetSchema>;

/** Send (or send again) the invitation of someone who hasn't set a password yet. */
export const sendInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
export type SendInvitation = z.infer<typeof sendInvitationSchema>;

export const acceptInvitationSchema = z.object({
  token: accountTokenSchema,
  name: z.string().trim().min(1).max(150),
  password: newPasswordSchema,
});
export type AcceptInvitation = z.infer<typeof acceptInvitationSchema>;

/** A request for a client account from the sign-in page. Approval emails a link to choose a password. */
export const signUpSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: z.string().trim().min(1).max(150),
  locale: localeSchema,
});
export type SignUp = z.infer<typeof signUpSchema>;
