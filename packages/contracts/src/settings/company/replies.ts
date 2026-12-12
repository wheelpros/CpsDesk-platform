import { z } from "zod";
import { localeSchema } from "../../shared/locale";

export const companyDetailsSchema = z.object({
  name: z.string(),
  nameAr: z.string().nullable(),
  legalName: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  supportEmail: z.string().nullable(),
  supportWhatsapp: z.string().nullable(),
  defaultLocale: localeSchema,
});
export type CompanyDetails = z.infer<typeof companyDetailsSchema>;
