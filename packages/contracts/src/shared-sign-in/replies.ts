import { z } from "zod";

/** Who Google says signed in. The nonce is the one the portal sent. */
export const sharedSignInIdentity = z.object({
  subject: z.string().min(1).max(255),
  email: z.string().min(3).max(320),
  emailVerified: z.boolean(),
  nonce: z.string(),
});
export type SharedSignInIdentity = z.infer<typeof sharedSignInIdentity>;
