/* The accounts a demo site lets you switch to, and its visitors' personal links. */
import { z } from "zod";
import { pageOf } from "../shared/paging";
import { DEMO_BUSINESS_TYPES } from "./requests";

export const demoAccountSchema = z.object({
  id: z.uuid(),
  kind: z.enum(["staff", "client"]),
  /** Staff only: director, super_admin, admin or account_manager. */
  role: z.string().nullable(),
  /** The visitor's, on the Director of their own demo. Sample people go by their role alone. */
  name: z.string().nullable(),
});
export type DemoAccount = z.infer<typeof demoAccountSchema>;

/** One account for each role, from the Director down to the client. */
export const demoAccountsSchema = z.array(demoAccountSchema);

/** Where a personal link stands. A stopped or ended one can be given more time while its demo is kept. */
export const DEMO_LINK_STATES = [
  "preparing",
  "failed",
  "not_opened",
  "active",
  "ended",
  "stopped",
] as const;
export type DemoLinkState = (typeof DEMO_LINK_STATES)[number];

export const demoLinkSchema = z.object({
  id: z.uuid(),
  visitorName: z.string(),
  company: z.string(),
  businessType: z.enum(DEMO_BUSINESS_TYPES),
  state: z.enum(DEMO_LINK_STATES),
  days: z.number().int(),
  /** Before the first opening, the last moment it can be opened. */
  endsAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  canExtend: z.boolean(),
});
export type DemoLink = z.infer<typeof demoLinkSchema>;

export const demoLinkListSchema = pageOf(demoLinkSchema).extend({
  /** Demos that can be open at once, and how many are. */
  limit: z.number().int(),
  active: z.number().int(),
});
export type DemoLinkList = z.infer<typeof demoLinkListSchema>;

/** The only time the demo site gives the address out: it doesn't keep the code in it. */
export const madeDemoLinkSchema = z.object({ link: demoLinkSchema, url: z.url() });
export type MadeDemoLink = z.infer<typeof madeDemoLinkSchema>;

/** What a visitor's link says before it is opened. Looking starts nothing. */
export const demoInvitationSchema = z.object({
  state: z.enum(["preparing", "ready", "ended"]),
  visitorName: z.string(),
  company: z.string(),
  days: z.number().int(),
  /** Null until the first opening. */
  endsAt: z.iso.datetime().nullable(),
  contactUrl: z.url(),
});
export type DemoInvitation = z.infer<typeof demoInvitationSchema>;

/** The demo's own address, with a pass that works once and for a minute. */
export const demoDoorSchema = z.object({ url: z.url() });
export type DemoDoor = z.infer<typeof demoDoorSchema>;

/**
 * What a visitor's additions and deletions are counted by: a page each, and
 * apart from it the phases of a project, the lines of a report and the notes
 * on an inquiry.
 */
export const DEMO_COUNTERS = [
  "activities",
  "announcements",
  "clients",
  "content",
  "contracts",
  "forms",
  "inquiries",
  "meetings",
  "messages",
  "notes",
  "phases",
  "projects",
  "reports",
] as const;
export type DemoCounter = (typeof DEMO_COUNTERS)[number];

/** How many items a visitor can still add and delete, by counter. */
export const demoAllowanceSchema = z.record(
  z.enum(DEMO_COUNTERS),
  z.object({ additions: z.number().int(), deletions: z.number().int() }),
);
export type DemoAllowance = z.infer<typeof demoAllowanceSchema>;
