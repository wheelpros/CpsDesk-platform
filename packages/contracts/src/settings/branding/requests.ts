/* The brand colour; logos arrive as multipart/form-data with one field, "logo". */
import { z } from "zod";
import { hexColorSchema } from "../../agency/replies";

/** Before re-encoding; what is kept is much smaller. */
export const LOGO_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const LOGO_VARIANTS = ["light", "dark"] as const;
export type LogoVariant = (typeof LOGO_VARIANTS)[number];

/** Null goes back to the default theme. */
export const setBrandColorSchema = z.object({ color: hexColorSchema.nullable() });
export type SetBrandColor = z.infer<typeof setBrandColorSchema>;
