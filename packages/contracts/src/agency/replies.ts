/* The agency a host name belongs to, and how it brands itself. */
import { z } from "zod";
import { localeSchema } from "../shared/locale";

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/)
  .transform((value) => value.toLowerCase());

/** Logo URLs carry a content hash, so a new logo shows at once and an old one caches forever. */
export const agencyBrandSchema = z.object({
  /** #rrggbb, or null for the default theme. */
  color: hexColorSchema.nullable(),
  logoUrl: z.string().nullable(),
  /** For dark backgrounds. Null means the light logo is used there too. */
  logoDarkUrl: z.string().nullable(),
});
export type AgencyBrand = z.infer<typeof agencyBrandSchema>;

/** Until when a visitor's copy of the demo answers, and where to ask for more. */
const demoCopySchema = z.object({
  endsAt: z.iso.datetime(),
  ended: z.boolean(),
  contactUrl: z.url(),
});

/** The agency the current host name belongs to: what the shell needs to brand itself. */
export const agencySchema = z.object({
  id: z.uuid(),
  subdomain: z.string(),
  name: z.string(),
  nameAr: z.string().nullable(),
  defaultLocale: localeSchema,
  /** Where the agency's calendar day turns over, as an IANA name. */
  timeZone: z.string(),
  /** How people can sign in on this agency's page. */
  signInMethods: z.array(z.enum(["password", "google"])),
  brand: agencyBrandSchema,
  /** For the footer and the sign-in page. */
  legalName: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  support: z.object({ email: z.string().nullable(), whatsapp: z.string().nullable() }),
  /** A demo site, where signed-in people can switch accounts to see each role. */
  demo: z.boolean(),
  /** Whether someone new can ask for a client account here. */
  signUpOpen: z.boolean(),
  /** The demo whose Director gives visitors personal links. */
  givesDemoLinks: z.boolean(),
  /** The desk that follows demo requests up, instead of an agency's portal. */
  salesDesk: z.boolean(),
  /** Set on a visitor's own copy of the demo only. */
  demoCopy: demoCopySchema.nullable(),
});
export type Agency = z.infer<typeof agencySchema>;

/** Where the agency that used to have this host name is now. */
export const movedAgencySchema = z.object({ origin: z.url({ protocol: /^https?$/ }) });
export type MovedAgency = z.infer<typeof movedAgencySchema>;
