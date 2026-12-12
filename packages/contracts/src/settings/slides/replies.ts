import { z } from "zod";
import { listOf } from "../../shared/paging";

/** What the sign-in page shows: visible slides only. */
export const publicSlideSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  subtitle: z.string().nullable(),
  /** Carries the picture's hash, so a new picture shows at once. */
  imageUrl: z.string(),
});
export type PublicSlide = z.infer<typeof publicSlideSchema>;
export const publicSlideListSchema = listOf(publicSlideSchema);

export const loginSlideSchema = publicSlideSchema.extend({ hidden: z.boolean() });
export type LoginSlide = z.infer<typeof loginSlideSchema>;
export const loginSlideListSchema = listOf(loginSlideSchema);
export type LoginSlideList = z.infer<typeof loginSlideListSchema>;
