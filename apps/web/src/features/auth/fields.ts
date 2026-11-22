import { z } from "zod";

/* Form fields shared by the signed-out pages. Messages are locale keys. */

export const emailField = z
  .string()
  .trim()
  .min(1, "auth.emailRequired")
  .pipe(z.email("auth.emailInvalid"));
