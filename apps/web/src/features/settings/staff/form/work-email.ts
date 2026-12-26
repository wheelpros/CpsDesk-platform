import { z } from "zod";
import { ApiRequestError } from "@/shared/lib/api";

/** A colleague's email, asked for in the third person. */
export const workEmail = z
  .string()
  .trim()
  .min(1, "settings.staff.form.emailRequired")
  .max(254, "settings.staff.form.emailInvalid")
  .pipe(z.email("settings.staff.form.emailInvalid"));

const REFUSALS = new Set(["email_taken", "email_deactivated"]);

/** The locale key of a refusal that is about the email itself, to show on its field. */
export const emailRefusal = (error: unknown): string | undefined =>
  error instanceof ApiRequestError && REFUSALS.has(error.code)
    ? `settings.refusals.${error.code}`
    : undefined;
