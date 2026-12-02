/* The accounts a demo site lets you switch to. */
import { z } from "zod";

export const demoAccountSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  kind: z.enum(["staff", "client"]),
  /** Staff only: director, super_admin, admin or account_manager. */
  role: z.string().nullable(),
});
export type DemoAccount = z.infer<typeof demoAccountSchema>;

/** Staff first, from the Director down, then clients. */
export const demoAccountsSchema = z.array(demoAccountSchema);
