/*
 * Sign-in slides. A new slide is multipart/form-data: the text fields first,
 * then the picture under "image".
 */
import { z } from "zod";
import { optionalText } from "../../shared/contact-fields";

export const SLIDE_TITLE_MAX_LENGTH = 80;
export const SLIDE_SUBTITLE_MAX_LENGTH = 160;
export const SLIDE_IMAGE_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_LOGIN_SLIDES = 8;

export const slideTextSchema = z.object({
  title: z.string().trim().min(1).max(SLIDE_TITLE_MAX_LENGTH),
  subtitle: optionalText(SLIDE_SUBTITLE_MAX_LENGTH),
});
export type SlideText = z.infer<typeof slideTextSchema>;

export const updateSlideSchema = slideTextSchema.extend({ hidden: z.boolean() });
export type UpdateSlide = z.infer<typeof updateSlideSchema>;

/** Every slide's id, in the new order. */
export const reorderSlidesSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(MAX_LOGIN_SLIDES),
});
export type ReorderSlides = z.infer<typeof reorderSlidesSchema>;
