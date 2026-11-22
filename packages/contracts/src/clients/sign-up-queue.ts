/* The queue of people asking to become clients, as staff see it. */
import { z } from "zod";
import { pageOf } from "../shared/paging";

/** Someone's request for a client account, waiting on staff. */
export const signUpRequestSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  company: z.string(),
  createdAt: z.iso.datetime(),
});
export type SignUpRequest = z.infer<typeof signUpRequestSchema>;

export const signUpRequestPageSchema = pageOf(signUpRequestSchema);
export type SignUpRequestPage = z.infer<typeof signUpRequestPageSchema>;

export const signUpRequestDetailSchema = signUpRequestSchema.extend({
  /** An approved client already uses this company name: maybe a duplicate. */
  companyTaken: z.boolean(),
});
export type SignUpRequestDetail = z.infer<typeof signUpRequestDetailSchema>;

/** Approving a request makes it a client; the reply says which. */
export const approvedSignUpSchema = z.object({ clientId: z.uuid() });
export type ApprovedSignUp = z.infer<typeof approvedSignUpSchema>;
