import { z } from "zod";
import {
  JOB_TITLE_MAX_LENGTH,
  phoneSchema,
  whatsappSchema,
  type MyProfile,
} from "@cpsdesk/contracts";

export const contactForm = z.object({
  name: z.string().trim().min(1, "profile.details.nameRequired").max(150, "shared.tooLong"),
  jobTitle: z.string().trim().max(JOB_TITLE_MAX_LENGTH, "shared.tooLong"),
  phone: z
    .string()
    .refine((v) => phoneSchema.safeParse(v).success, "clientProfile.edit.phoneInvalid"),
  whatsapp: z
    .string()
    .refine((v) => whatsappSchema.safeParse(v).success, "clientProfile.edit.whatsappInvalid"),
});
export type ContactValues = z.infer<typeof contactForm>;

export const contactValues = ({ name, company, phone, whatsapp }: MyProfile): ContactValues => ({
  name,
  jobTitle: company?.jobTitle ?? "",
  phone: phone ?? "",
  whatsapp: whatsapp ?? "",
});
