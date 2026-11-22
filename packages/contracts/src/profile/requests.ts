/* What a signed-in person sends about themself and, as a client's owner, their team. */
import { z } from "zod";
import { DESCRIPTION_MAX_LENGTH } from "../clients/limits";
import {
  emailSchema,
  optionalText,
  phoneSchema,
  websiteSchema,
  whatsappSchema,
} from "../shared/contact-fields";

/**
 * Your own details. `company` is for a client's owner only; the company
 * name itself stays with the account team.
 */
export const updateMyProfileSchema = z.object({
  name: z.string().trim().min(1).max(150),
  phone: phoneSchema,
  whatsapp: whatsappSchema,
  company: z
    .object({
      website: websiteSchema,
      description: optionalText(DESCRIPTION_MAX_LENGTH),
    })
    .optional(),
});
export type UpdateMyProfile = z.infer<typeof updateMyProfileSchema>;
export type UpdateMyProfileInput = z.input<typeof updateMyProfileSchema>;

export const inviteTeammateSchema = z.object({ email: emailSchema });
export type InviteTeammate = z.infer<typeof inviteTeammateSchema>;
