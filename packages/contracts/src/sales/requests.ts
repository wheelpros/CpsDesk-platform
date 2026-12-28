/* What the website sends the sales desk, and what the desk's own pages do with it. */
import { z } from "zod";
import { createDemoLinkSchema } from "../demo/requests";
import { emailSchema, optionalText, phoneSchema } from "../shared/contact-fields";
import { pageQuerySchema } from "../shared/paging";
import { INDUSTRIES } from "./industries";

export const DEMO_REQUEST_STATUSES = ["new", "contacted", "demo_sent", "closed"] as const;
export type DemoRequestStatus = (typeof DEMO_REQUEST_STATUSES)[number];

/** The longest message a visitor can send, and the longest note kept about them. */
export const DEMO_REQUEST_TEXT_MAX = 2000;

/** Someone asking to see the demo. A null industry means they didn't say. */
export const newDemoRequestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(80),
  email: emailSchema,
  phone: phoneSchema.default(null),
  industry: z.enum(INDUSTRIES).nullable().default(null),
  message: optionalText(DEMO_REQUEST_TEXT_MAX).default(null),
});
export type NewDemoRequest = z.infer<typeof newDemoRequestSchema>;

/** ?page=&search=&status= on the requests page. */
export const demoRequestsQuerySchema = pageQuerySchema.extend({
  status: z.enum(DEMO_REQUEST_STATUSES).optional().catch(undefined),
});
export type DemoRequestsQuery = z.infer<typeof demoRequestsQuerySchema>;

export const demoRequestStatusSchema = z.object({ status: z.enum(DEMO_REQUEST_STATUSES) });
export type DemoRequestStatusChange = z.infer<typeof demoRequestStatusSchema>;

export const demoRequestNoteSchema = z.object({ note: optionalText(DEMO_REQUEST_TEXT_MAX) });
export type DemoRequestNote = z.infer<typeof demoRequestNoteSchema>;

/** A demo for someone. Their email and industry stay on the desk, which picks the sample data. */
export const createDemoSchema = createDemoLinkSchema
  .omit({ businessType: true })
  .extend({ email: emailSchema, industry: z.enum(INDUSTRIES) });
export type CreateDemo = z.infer<typeof createDemoSchema>;
