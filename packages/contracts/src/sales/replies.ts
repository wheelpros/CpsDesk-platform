import { z } from "zod";
import { madeDemoLinkSchema } from "../demo/replies";
import { DEMO_BUSINESS_TYPES } from "../demo/requests";
import { pageOf } from "../shared/paging";
import { DEMO_REQUEST_STATUSES } from "./requests";

export const demoRequestSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  company: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  businessType: z.enum(DEMO_BUSINESS_TYPES).nullable(),
  message: z.string().nullable(),
  status: z.enum(DEMO_REQUEST_STATUSES),
  note: z.string().nullable(),
  /** The demo made for them, while there is one. */
  demoLinkId: z.uuid().nullable(),
  receivedAt: z.iso.datetime(),
});
export type DemoRequest = z.infer<typeof demoRequestSchema>;

export const demoRequestPageSchema = pageOf(demoRequestSchema).extend({
  /** How many the search finds in each status, whichever one is on screen. */
  counts: z.record(z.enum(DEMO_REQUEST_STATUSES), z.number().int().nonnegative()),
});
export type DemoRequestPage = z.infer<typeof demoRequestPageSchema>;

/** A demo just made, and the request it answers, now marked as sent. */
export const sentDemoSchema = madeDemoLinkSchema.extend({ request: demoRequestSchema });
export type SentDemo = z.infer<typeof sentDemoSchema>;

/** A demo's personal link as the desk keeps it, and who it is for. */
export const savedDemoLinkSchema = z.object({
  url: z.url(),
  visitorName: z.string(),
  email: z.string(),
});
export type SavedDemoLink = z.infer<typeof savedDemoLinkSchema>;
