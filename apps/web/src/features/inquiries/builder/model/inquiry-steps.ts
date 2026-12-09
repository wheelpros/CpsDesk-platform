import type { InquiryFormValues } from "./inquiry-form-schema";

/** The builder's steps, in order: what visitors read, what they answer, the team's settings, a last look. */
export const INQUIRY_STEPS = ["details", "questions", "settings", "preview"] as const;
export type InquiryStep = (typeof INQUIRY_STEPS)[number];

export const INQUIRY_STEP_FIELDS: Record<InquiryStep, readonly (keyof InquiryFormValues)[]> = {
  details: ["title", "intro", "slug"],
  questions: ["emailRule", "phoneRule", "questions", "thankYou"],
  settings: ["ownerUserId", "reference", "closesOn"],
  preview: [],
};
