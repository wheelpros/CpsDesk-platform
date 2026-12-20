/* What a signed-in person sends about themself and, as a client's owner, their company and team. */
import { z } from "zod";
import {
  COMPANY_NAME_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  JOB_TITLE_MAX_LENGTH,
} from "../clients/limits";
import {
  emailSchema,
  optionalText,
  phoneSchema,
  websiteSchema,
  whatsappSchema,
} from "../shared/contact-fields";

/** Your own details. The email stays with the agency. */
export const updateMyProfileSchema = z.object({
  name: z.string().trim().min(1).max(150),
  /** Clients only; staff have none, and leaving it out changes nothing. */
  jobTitle: optionalText(JOB_TITLE_MAX_LENGTH).optional(),
});
export type UpdateMyProfile = z.infer<typeof updateMyProfileSchema>;
export type UpdateMyProfileInput = z.input<typeof updateMyProfileSchema>;

/** A client's company, as its owner changes it. */
export const updateMyCompanySchema = z.object({
  name: z.string().trim().min(1).max(COMPANY_NAME_MAX_LENGTH),
  legalName: optionalText(COMPANY_NAME_MAX_LENGTH).optional(),
  phone: phoneSchema.optional(),
  whatsapp: whatsappSchema.optional(),
  website: websiteSchema,
  description: optionalText(DESCRIPTION_MAX_LENGTH),
});
export type UpdateMyCompany = z.infer<typeof updateMyCompanySchema>;
export type UpdateMyCompanyInput = z.input<typeof updateMyCompanySchema>;

export const inviteTeammateSchema = z.object({
  email: emailSchema,
  jobTitle: optionalText(JOB_TITLE_MAX_LENGTH).optional(),
});
export type InviteTeammate = z.infer<typeof inviteTeammateSchema>;
export type InviteTeammateInput = z.input<typeof inviteTeammateSchema>;
