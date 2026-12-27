import { DEMO_BUSINESS_TYPES, DEMO_DAYS_MAX } from "@cpsdesk/contracts";
import { z } from "zod";
import { emailField } from "@/features/auth/fields";

const days = z
  .number("settings.demoLinks.errors.days")
  .int("settings.demoLinks.errors.days")
  .min(1, "settings.demoLinks.errors.days")
  .max(DEMO_DAYS_MAX, "settings.demoLinks.errors.days");

const name = (missing: string, longest: number) =>
  z.string().trim().min(1, missing).max(longest, "settings.tooLong");

export const newLinkForm = z.object({
  visitorName: name("settings.demoLinks.errors.visitorName", 120),
  company: name("settings.demoLinks.errors.company", 80),
  email: emailField,
  businessType: z.enum(DEMO_BUSINESS_TYPES, "settings.demoLinks.errors.type"),
  days,
});
export type NewLinkForm = z.infer<typeof newLinkForm>;

export const extendLinkForm = z.object({ days });
export type ExtendLinkForm = z.infer<typeof extendLinkForm>;
