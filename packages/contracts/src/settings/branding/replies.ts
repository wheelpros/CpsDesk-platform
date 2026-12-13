import { agencyBrandSchema, type AgencyBrand } from "../../agency/replies";

/** Settings > Branding shows exactly what the shell brands itself with. */
export const brandingSchema = agencyBrandSchema;
export type Branding = AgencyBrand;
