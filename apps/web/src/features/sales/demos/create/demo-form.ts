import { DEMO_BUSINESS_TYPES, DEMO_DAYS_MAX } from "@cpsdesk/contracts";
import { z } from "zod";
import { emailField } from "@/features/auth/fields";

const WRONG_DAYS = "sales.demos.errors.days";
const days = z.number(WRONG_DAYS).int(WRONG_DAYS).min(1, WRONG_DAYS).max(DEMO_DAYS_MAX, WRONG_DAYS);

const name = (missing: string, longest: number) =>
  z.string().trim().min(1, missing).max(longest, "settings.tooLong");

export const demoForm = z.object({
  visitorName: name("sales.demos.errors.visitorName", 120),
  company: name("sales.demos.errors.company", 80),
  email: emailField,
  businessType: z.enum(DEMO_BUSINESS_TYPES, "sales.demos.errors.type"),
  days,
});
export type DemoForm = z.infer<typeof demoForm>;

export const extendForm = z.object({ days });
export type ExtendForm = z.infer<typeof extendForm>;
