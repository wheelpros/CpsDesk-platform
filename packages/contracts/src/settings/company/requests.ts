/* The company details the Director edits in Settings > General. */
import { z } from "zod";
import { optionalText, websiteSchema, whatsappSchema } from "../../shared/contact-fields";
import { localeSchema } from "../../shared/locale";

export const PORTAL_NAME_MAX_LENGTH = 80;
export const LEGAL_NAME_MAX_LENGTH = 150;

const optionalEmailSchema = optionalText(254)
  .transform((value) => value?.toLowerCase() ?? null)
  .refine((value) => value === null || z.email().safeParse(value).success, "Enter an email");

export const updateCompanyDetailsSchema = z.object({
  name: z.string().trim().min(1).max(PORTAL_NAME_MAX_LENGTH),
  /** The portal's name on Arabic pages; empty uses name. */
  nameAr: optionalText(PORTAL_NAME_MAX_LENGTH),
  legalName: optionalText(LEGAL_NAME_MAX_LENGTH),
  websiteUrl: websiteSchema,
  supportEmail: optionalEmailSchema,
  supportWhatsapp: whatsappSchema,
  /** The language a new person starts in, until they choose their own. */
  defaultLocale: localeSchema,
});
export type UpdateCompanyDetails = z.infer<typeof updateCompanyDetailsSchema>;
export type UpdateCompanyDetailsInput = z.input<typeof updateCompanyDetailsSchema>;
