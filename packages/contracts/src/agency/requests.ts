/* What the platform needs to open an agency. No agency can send this: it is for platform tools only. */
import { z } from "zod";
import { emailSchema, optionalText } from "../shared/contact-fields";
import { localeSchema } from "../shared/locale";
import { timeZoneSchema } from "../shared/time-zone";
import { hexColorSchema } from "./replies";
import { dedicatedSubdomainSchema, subdomainSchema } from "./subdomain";

const AGENCY_NAME_MAX_LENGTH = 80;
const DIRECTOR_NAME_MAX_LENGTH = 150;

export const openAgencySchema = z.object({
  subdomain: subdomainSchema,
  name: z.string().trim().min(1).max(AGENCY_NAME_MAX_LENGTH),
  /** The portal's name on Arabic pages; none uses name. */
  nameAr: optionalText(AGENCY_NAME_MAX_LENGTH).default(null),
  defaultLocale: localeSchema,
  /** None keeps a starting guess that the Director's browser corrects. */
  timeZone: timeZoneSchema.nullable().default(null),
  brandColor: hexColorSchema.nullable().default(null),
  director: z.object({
    name: z.string().trim().min(1).max(DIRECTOR_NAME_MAX_LENGTH),
    email: emailSchema,
  }),
});
export type OpenAgency = z.infer<typeof openAgencySchema>;

/** The same for a server that holds one company only. */
export const openDedicatedAgencySchema = openAgencySchema.extend({
  subdomain: dedicatedSubdomainSchema,
});
