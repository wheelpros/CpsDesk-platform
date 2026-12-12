import { z } from "zod";
import {
  LEGAL_NAME_MAX_LENGTH,
  localeSchema,
  PORTAL_NAME_MAX_LENGTH,
  websiteSchema,
  whatsappSchema,
  type CompanyDetails,
} from "@cpsdesk/contracts";

const optionalEmail = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "settings.company.emailInvalid",
  );

/* The rules the API checks, with the reader's own messages. */
export const companyForm = z.object({
  name: z
    .string()
    .trim()
    .min(1, "settings.company.nameRequired")
    .max(PORTAL_NAME_MAX_LENGTH, "settings.tooLong"),
  nameAr: z.string().trim().max(PORTAL_NAME_MAX_LENGTH, "settings.tooLong"),
  legalName: z.string().trim().max(LEGAL_NAME_MAX_LENGTH, "settings.tooLong"),
  websiteUrl: z
    .string()
    .refine((value) => websiteSchema.safeParse(value).success, "settings.company.websiteInvalid"),
  supportEmail: optionalEmail,
  supportWhatsapp: z
    .string()
    .refine((value) => whatsappSchema.safeParse(value).success, "settings.company.whatsappInvalid"),
  defaultLocale: localeSchema,
});
export type CompanyForm = z.infer<typeof companyForm>;

export const companyFormValues = (saved: CompanyDetails): CompanyForm => ({
  name: saved.name,
  nameAr: saved.nameAr ?? "",
  legalName: saved.legalName ?? "",
  websiteUrl: saved.websiteUrl ?? "",
  supportEmail: saved.supportEmail ?? "",
  supportWhatsapp: saved.supportWhatsapp ?? "",
  defaultLocale: saved.defaultLocale,
});
