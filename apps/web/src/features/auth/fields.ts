import { PASSWORD_MIN_LENGTH, PASSWORD_NOT_BLANK } from "@cpsdesk/contracts";
import { z } from "zod";

/* Form fields shared by the signed-out pages. Messages are locale keys. */

export const emailField = z
  .string()
  .trim()
  .min(1, "auth.emailRequired")
  .pipe(z.email("auth.emailInvalid"));

export const newPasswordField = z
  .string()
  .min(1, "auth.newPasswordRequired")
  .min(PASSWORD_MIN_LENGTH, "auth.passwordTooShort")
  .max(200, "auth.passwordTooLong")
  .regex(PASSWORD_NOT_BLANK, "auth.passwordOnlySpaces");

/** A new password typed twice, as on the original portal's reset page. */
export const newPasswordForm = z
  .object({ password: newPasswordField, confirm: z.string().min(1, "auth.confirmRequired") })
  .refine((form) => form.password === form.confirm, {
    path: ["confirm"],
    message: "auth.passwordsDiffer",
  });
export type NewPasswordForm = z.infer<typeof newPasswordForm>;

export { PASSWORD_MIN_LENGTH };
