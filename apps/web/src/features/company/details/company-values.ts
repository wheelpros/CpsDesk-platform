import { z } from "zod";
import {
  COMPANY_NAME_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  websiteSchema,
  type MyCompany,
} from "@cpsdesk/contracts";

export const companyForm = z.object({
  name: z
    .string()
    .trim()
    .min(1, "companySettings.company.nameRequired")
    .max(COMPANY_NAME_MAX_LENGTH, "shared.tooLong"),
  website: z
    .string()
    .refine((v) => websiteSchema.safeParse(v).success, "clientProfile.edit.websiteInvalid"),
  description: z.string().max(DESCRIPTION_MAX_LENGTH, "shared.tooLong"),
});
export type CompanyValues = z.infer<typeof companyForm>;

export const companyValues = ({ name, website, description }: MyCompany): CompanyValues => ({
  name,
  website: website ?? "",
  description: description ?? "",
});
