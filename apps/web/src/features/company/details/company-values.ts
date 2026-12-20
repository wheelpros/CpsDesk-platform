import { z } from "zod";
import {
  COMPANY_NAME_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  phoneSchema,
  whatsappSchema,
  websiteSchema,
  type MyCompany,
} from "@cpsdesk/contracts";

export const companyForm = z.object({
  name: z
    .string()
    .trim()
    .min(1, "companySettings.company.nameRequired")
    .max(COMPANY_NAME_MAX_LENGTH, "shared.tooLong"),
  legalName: z.string().trim().max(COMPANY_NAME_MAX_LENGTH, "shared.tooLong"),
  phone: z
    .string()
    .refine((v) => phoneSchema.safeParse(v).success, "clientProfile.edit.phoneInvalid"),
  whatsapp: z
    .string()
    .refine((v) => whatsappSchema.safeParse(v).success, "clientProfile.edit.whatsappInvalid"),
  website: z
    .string()
    .refine((v) => websiteSchema.safeParse(v).success, "clientProfile.edit.websiteInvalid"),
  description: z.string().max(DESCRIPTION_MAX_LENGTH, "shared.tooLong"),
});
export type CompanyValues = z.infer<typeof companyForm>;

export const companyValues = ({
  name,
  legalName,
  phone,
  whatsapp,
  website,
  description,
}: MyCompany): CompanyValues => ({
  name,
  legalName: legalName ?? "",
  phone: phone ?? "",
  whatsapp: whatsapp ?? "",
  website: website ?? "",
  description: description ?? "",
});
