/* What the demo site's account switcher, its Demo links page and its visitors send. */
import { z } from "zod";
import { emailSchema } from "../shared/contact-fields";

export const switchDemoAccountSchema = z.object({ userId: z.uuid() });
export type SwitchDemoAccount = z.infer<typeof switchDemoAccountSchema>;

/** The kinds of company a private demo can be about. */
export const DEMO_BUSINESS_TYPES = [
  "marketing_agency",
  "creative_studio",
  "consultancy",
  "accounting",
  "law_firm",
  "architecture",
] as const;
export type DemoBusinessType = (typeof DEMO_BUSINESS_TYPES)[number];

export const DEMO_DAYS_MAX = 90;
const demoDaysSchema = z.number().int().min(1).max(DEMO_DAYS_MAX);

/** Who a personal demo link is for, and how long their demo lasts once they open it. */
export const createDemoLinkSchema = z.object({
  visitorName: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(80),
  email: emailSchema,
  businessType: z.enum(DEMO_BUSINESS_TYPES),
  days: demoDaysSchema,
});
export type CreateDemoLink = z.infer<typeof createDemoLinkSchema>;

export const extendDemoLinkSchema = z.object({ days: demoDaysSchema });
export type ExtendDemoLink = z.infer<typeof extendDemoLinkSchema>;

/** The secret end of a personal link. A malformed one is simply not found, like any other wrong one. */
export const demoCodeSchema = z.object({ code: z.string().min(1).max(100) });
export type DemoCode = z.infer<typeof demoCodeSchema>;

/** What opening a link hands over, to be spent at once on the demo's own address. */
export const demoPassSchema = z.object({ pass: z.string().min(1).max(100) });
export type DemoPass = z.infer<typeof demoPassSchema>;
