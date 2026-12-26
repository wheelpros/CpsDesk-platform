/* Who is signed in, and what an invitation page shows. */
import { z } from "zod";
import { localeSchema } from "../shared/locale";

export const currentUserSchema = z.object({
  id: z.uuid(),
  kind: z.enum(["staff", "client"]),
  /** Staff only: director, admin, super_admin or account_manager. */
  role: z.string().nullable(),
  name: z.string(),
  email: z.string(),
  locale: localeSchema.nullable(),
  /** Every permission key the person holds, for showing and hiding parts of the app. */
  permissions: z.array(z.string()),
  /** A client who owns their company's account; only they use Messages. */
  ownsCompany: z.boolean(),
});
export type CurrentUser = z.infer<typeof currentUserSchema>;

/** What the invitation page shows before the person sets a password. */
export const invitationSchema = z.object({
  email: z.string(),
  name: z.string(),
  invitedBy: z.string().nullable(),
});
export type Invitation = z.infer<typeof invitationSchema>;

/** Whose email a confirmation link changes, and to what. */
export const emailChangeSchema = z.object({ name: z.string(), email: z.string() });
export type EmailChange = z.infer<typeof emailChangeSchema>;
