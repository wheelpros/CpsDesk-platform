/* What the demo site is sent by its account switcher, its visitors and the sales desk. */
import { z } from "zod";
import { PAGE_SIZE, pageQuerySchema } from "../shared/paging";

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
/** What the form starts with. */
export const DEMO_DAYS_USUAL = 7;
const demoDaysSchema = z.number().int().min(1).max(DEMO_DAYS_MAX);

/**
 * Who a personal demo link is for, and how long their demo lasts once they open
 * it. The demo site is told no more about them than its welcome page shows.
 */
export const createDemoLinkSchema = z.object({
  visitorName: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(80),
  businessType: z.enum(DEMO_BUSINESS_TYPES),
  days: demoDaysSchema,
});
export type CreateDemoLink = z.infer<typeof createDemoLinkSchema>;

/** ?page= on the links, or ?ids=a,b for the ones a page already knows of. */
export const demoLinksQuerySchema = pageQuerySchema.pick({ page: true }).extend({
  ids: z
    .string()
    .transform((ids) => ids.split(","))
    .pipe(z.array(z.uuid()).max(PAGE_SIZE))
    .optional(),
});
export type DemoLinksQuery = z.infer<typeof demoLinksQuerySchema>;

export const extendDemoLinkSchema = z.object({ days: demoDaysSchema });
export type ExtendDemoLink = z.infer<typeof extendDemoLinkSchema>;

/** The secret end of a personal link. A malformed one is simply not found, like any other wrong one. */
export const demoCodeSchema = z.object({ code: z.string().min(1).max(100) });
export type DemoCode = z.infer<typeof demoCodeSchema>;

/** What opening a link hands over, to be spent at once on the demo's own address. */
export const demoPassSchema = z.object({ pass: z.string().min(1).max(100) });
export type DemoPass = z.infer<typeof demoPassSchema>;
